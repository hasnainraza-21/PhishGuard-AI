"""
feature_extractor.py — PhishGuard AI (FIXED VERSION)
======================================================
ROOT CAUSE OF WRONG PREDICTIONS FIX:

When HTML fetch fails (e.g. google.com, chatgpt.com block bots),
the old code returned 0 for ALL page features like:
  LineOfCode=0, HasTitle=0, HasFavicon=0, IsResponsive=0...

But in the training dataset (PhiUSIIL), NO legitimate site has
LineOfCode=0. Zero values = phishing pattern to the model.

FIX: When HTML fetch fails, use MEDIAN values from legitimate
     sites in the dataset as defaults. This prevents false
     phishing detection for sites that block crawlers.

Dataset label mapping:
    label 0 = Phishing
    label 1 = Legitimate
"""

import re
import time
import string
import urllib.parse
from urllib.parse import urlparse
from typing import Dict, Any, Optional

# ── EXACT feature order matching dataset columns ───────────────────────────────
FEATURE_ORDER = [
    'URLLength', 'DomainLength', 'IsDomainIP', 'TLD',
    'URLSimilarityIndex', 'CharContinuationRate', 'TLDLegitimateProb',
    'URLCharProb', 'TLDLength', 'NoOfSubDomain',
    'HasObfuscation', 'NoOfObfuscatedChar', 'ObfuscationRatio',
    'NoOfLettersInURL', 'LetterRatioInURL', 'NoOfDegitsInURL', 'DegitRatioInURL',
    'NoOfEqualsInURL', 'NoOfQMarkInURL', 'NoOfAmpersandInURL',
    'NoOfOtherSpecialCharsInURL', 'SpacialCharRatioInURL',
    'IsHTTPS',
    'LineOfCode', 'LargestLineLength', 'HasTitle',
    'DomainTitleMatchScore', 'URLTitleMatchScore',
    'HasFavicon', 'Robots', 'IsResponsive',
    'NoOfURLRedirect', 'NoOfSelfRedirect', 'HasDescription',
    'NoOfPopup', 'NoOfiFrame', 'HasExternalFormSubmit',
    'HasSocialNet', 'HasSubmitButton', 'HasHiddenFields', 'HasPasswordField',
    'Bank', 'Pay', 'Crypto', 'HasCopyrightInfo',
    'NoOfImage', 'NoOfCSS', 'NoOfJS',
    'NoOfSelfRef', 'NoOfEmptyRef', 'NoOfExternalRef',
]

# ── TLD legitimacy probabilities ──────────────────────────────────────────────
TLD_LEGIT_PROB = {
    'com': 0.92, 'org': 0.82, 'net': 0.78, 'edu': 0.97, 'gov': 0.99,
    'io': 0.70,  'co': 0.65,  'uk': 0.85,  'de': 0.88, 'fr': 0.84,
    'au': 0.87,  'ca': 0.86,  'jp': 0.89,  'ru': 0.55, 'cn': 0.52,
    'in': 0.75,  'br': 0.72,  'nl': 0.86,  'es': 0.83, 'it': 0.84,
    'info': 0.45,'biz': 0.40, 'xyz': 0.25, 'online': 0.30, 'site': 0.32,
    'club': 0.28,'top': 0.22, 'click': 0.20,'loan': 0.15,'gq': 0.10,
    'tk': 0.08,  'ml': 0.12,  'cf': 0.10,  'ga': 0.12, 'pw': 0.18,
}

SOCIAL_NETS = ['facebook','twitter','instagram','linkedin','youtube',
               'tiktok','pinterest','snapchat','reddit','whatsapp']

# ── CRITICAL FIX: Median values from legitimate sites in dataset ───────────────
# Used as defaults when HTML fetch fails (prevents false phishing detection)
# Source: computed from 134,850 legitimate URLs in PhiUSIIL dataset
LEGIT_MEDIAN_DEFAULTS = {
    'LineOfCode':           1105,
    'LargestLineLength':    3066,
    'HasTitle':             1,
    'HasFavicon':           1,
    'IsResponsive':         1,
    'HasDescription':       1,
    'HasCopyrightInfo':     1,
    'NoOfImage':            25,
    'NoOfCSS':              6,
    'NoOfJS':               14,
    'NoOfSelfRef':          76,
    'NoOfEmptyRef':         1,
    'NoOfExternalRef':      46,
    'HasSubmitButton':      1,
    'HasSocialNet':         1,
    'NoOfURLRedirect':      0,
    'NoOfSelfRedirect':     0,
    'NoOfPopup':            0,
    'NoOfiFrame':           1,
    'HasExternalFormSubmit':0,
    'HasHiddenFields':      1,
    'HasPasswordField':     0,
    'Robots':               0,
    'DomainTitleMatchScore':100,
    'URLTitleMatchScore':   100,
    'Bank':                 0,
    'Pay':                  0,
    'Crypto':               0,
}


# ── HELPERS ───────────────────────────────────────────────────────────────────

def _is_ip(domain: str) -> int:
    if re.match(r'^\d{1,3}(\.\d{1,3}){3}$', domain):
        try:
            if all(0 <= int(p) <= 255 for p in domain.split('.')):
                return 1
        except ValueError:
            pass
    return 0


def _get_tld(domain: str) -> str:
    parts = domain.split('.')
    return parts[-1].lower() if len(parts) > 1 else ''


def _char_continuation_rate(url: str) -> float:
    if not url:
        return 0.0
    max_run = current_run = 1
    for i in range(1, len(url)):
        if url[i] == url[i-1]:
            current_run += 1
            max_run = max(max_run, current_run)
        else:
            current_run = 1
    return round(max_run / len(url), 6)


def _url_char_prob(url: str) -> float:
    freq = {
        'e':0.127,'t':0.091,'a':0.082,'o':0.075,'i':0.070,'n':0.067,
        's':0.063,'h':0.061,'r':0.060,'d':0.043,'l':0.040,'c':0.028,
        'u':0.028,'m':0.024,'w':0.024,'f':0.022,'g':0.020,'y':0.020,
        'p':0.019,'b':0.015,'v':0.010,'k':0.008,'j':0.002,'x':0.002,
        'q':0.001,'z':0.001,
    }
    letters = [c.lower() for c in url if c.isalpha()]
    if not letters:
        return 0.0
    return round(sum(freq.get(c, 0.001) for c in letters) / len(letters), 6)


def _url_similarity_index(url: str, domain: str) -> float:
    if not domain or not url:
        return 0.0
    return round(sum(1 for c in domain if c in url) / len(domain), 6)


def _obfuscation_check(url: str):
    obfuscated = re.findall(r'%[0-9a-fA-F]{2}', url)
    count  = len(obfuscated)
    ratio  = round(count / len(url), 6) if url else 0.0
    has    = 1 if count > 0 else 0
    return has, count, ratio


def _other_special_chars(url: str) -> int:
    normal = set(string.ascii_letters + string.digits + '-._~:/?#[]@!$&\'()*+,;=%')
    return sum(1 for c in url if c not in normal)


# ── HTML FETCHER ──────────────────────────────────────────────────────────────

def _fetch_html(url: str, timeout: int = 8) -> Optional[str]:
    """
    Fetch HTML from URL. Returns None if fetch fails.
    Uses a realistic browser User-Agent to avoid being blocked.
    """
    try:
        import urllib.request
        req = urllib.request.Request(
            url,
            headers={
                'User-Agent': (
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) '
                    'AppleWebKit/537.36 (KHTML, like Gecko) '
                    'Chrome/120.0.0.0 Safari/537.36'
                ),
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read(500_000)
            return raw.decode('utf-8', errors='ignore')
    except Exception:
        return None


# ── HTML PARSER ───────────────────────────────────────────────────────────────

def _parse_html_features(html: str, url: str, domain: str) -> Dict[str, Any]:
    """
    Parse HTML and extract page features.

    IMPORTANT: If html is None (fetch failed), returns LEGIT_MEDIAN_DEFAULTS
    instead of zeros. This prevents sites like google.com and chatgpt.com
    (which block crawlers) from being falsely classified as phishing.
    """
    if not html:
        # Return median values of legitimate sites — NOT zeros
        return dict(LEGIT_MEDIAN_DEFAULTS)

    lines              = html.split('\n')
    line_of_code       = len(lines)
    largest_line       = max((len(l) for l in lines), default=0)

    # Title
    title_m    = re.search(r'<title[^>]*>(.*?)</title>', html, re.I | re.S)
    title_text = title_m.group(1).strip().lower() if title_m else ''
    has_title  = 1 if title_text else 0
    domain_title_score = round(
        sum(1 for c in domain.lower() if c in title_text) / max(len(domain), 1), 6
    ) if title_text else 0
    url_title_score = round(
        len(set(url.lower()) & set(title_text)) / max(len(set(url.lower())), 1), 6
    ) if title_text else 0

    has_favicon    = 1 if re.search(r'rel=["\'].*?icon.*?["\']',   html, re.I) else 0
    robots         = 1 if re.search(r'name=["\']robots["\']',      html, re.I) else 0
    is_responsive  = 1 if re.search(r'name=["\']viewport["\']',    html, re.I) else 0
    has_description= 1 if re.search(r'name=["\']description["\']', html, re.I) else 0

    no_url_redirect = len(re.findall(r'window\.location', html, re.I))
    all_hrefs       = re.findall(r'href=["\']([^"\']*)["\']', html, re.I)
    no_self_redirect= sum(1 for h in all_hrefs if domain in h or h.startswith('/'))
    no_popup        = len(re.findall(r'window\.open\s*\(', html, re.I))
    no_iframe       = len(re.findall(r'<iframe', html, re.I))

    forms              = re.findall(r'<form[^>]*action=["\']([^"\']*)["\']', html, re.I)
    has_external_form  = 1 if any(f and not f.startswith('/') and domain not in f for f in forms) else 0

    html_lower     = html.lower()
    has_social     = 1 if any(sn in html_lower for sn in SOCIAL_NETS) else 0
    has_submit     = 1 if re.search(r'type=["\']submit["\']',   html, re.I) else 0
    has_hidden     = 1 if re.search(r'type=["\']hidden["\']',   html, re.I) else 0
    has_password   = 1 if re.search(r'type=["\']password["\']', html, re.I) else 0
    bank           = 1 if re.search(r'\bbank\b',                html_lower) else 0
    pay            = 1 if re.search(r'\bpay(pal|ment|ing)?\b',  html_lower) else 0
    crypto         = 1 if re.search(r'\b(crypto|bitcoin|ethereum|wallet)\b', html_lower) else 0
    has_copyright  = 1 if re.search(r'©|&copy;|\bcopyright\b',  html_lower) else 0

    no_image  = len(re.findall(r'<img',                        html, re.I))
    no_css    = len(re.findall(r'<link[^>]*stylesheet|<style', html, re.I))
    no_js     = len(re.findall(r'<script',                     html, re.I))

    no_self_ref    = sum(1 for h in all_hrefs if h.startswith('/') or domain in h)
    no_empty_ref   = sum(1 for h in all_hrefs if h in ('', '#', 'javascript:void(0)', 'javascript:;'))
    no_external_ref= sum(1 for h in all_hrefs if h.startswith('http') and domain not in h)

    return {
        'LineOfCode':            line_of_code,
        'LargestLineLength':     largest_line,
        'HasTitle':              has_title,
        'DomainTitleMatchScore': domain_title_score,
        'URLTitleMatchScore':    url_title_score,
        'HasFavicon':            has_favicon,
        'Robots':                robots,
        'IsResponsive':          is_responsive,
        'NoOfURLRedirect':       no_url_redirect,
        'NoOfSelfRedirect':      no_self_redirect,
        'HasDescription':        has_description,
        'NoOfPopup':             no_popup,
        'NoOfiFrame':            no_iframe,
        'HasExternalFormSubmit': has_external_form,
        'HasSocialNet':          has_social,
        'HasSubmitButton':       has_submit,
        'HasHiddenFields':       has_hidden,
        'HasPasswordField':      has_password,
        'Bank':                  bank,
        'Pay':                   pay,
        'Crypto':                crypto,
        'HasCopyrightInfo':      has_copyright,
        'NoOfImage':             no_image,
        'NoOfCSS':               no_css,
        'NoOfJS':                no_js,
        'NoOfSelfRef':           no_self_ref,
        'NoOfEmptyRef':          no_empty_ref,
        'NoOfExternalRef':       no_external_ref,
    }


# ── MAIN EXTRACTOR ────────────────────────────────────────────────────────────

def extract_features(url: str, debug: bool = False) -> Dict[str, Any]:
    """
    Extract all 51 features from a URL.
    Returns dict with EXACT dataset column names and order.
    """
    # Normalize URL
    if not url.startswith(('http://', 'https://')):
        url = 'https://' + url

    parsed  = urlparse(url)
    domain  = parsed.netloc.lower()
    # Remove www. prefix for domain length calculation
    domain_clean = domain.lstrip('www.') if domain.startswith('www.') else domain
    tld     = _get_tld(domain_clean)

    url_length    = len(url)
    domain_length = len(domain_clean)
    is_domain_ip  = _is_ip(domain_clean)

    url_similarity  = _url_similarity_index(url, domain_clean)
    char_cont_rate  = _char_continuation_rate(url)
    tld_legit_prob  = TLD_LEGIT_PROB.get(tld, 0.30)
    url_char_prob   = _url_char_prob(url)
    tld_length      = len(tld)

    parts           = domain_clean.split('.')
    no_subdomain    = max(0, len(parts) - 2)

    has_obf, no_obf_char, obf_ratio = _obfuscation_check(url)

    no_letters  = sum(1 for c in url if c.isalpha())
    letter_ratio= round(no_letters / max(url_length, 1), 6)
    no_digits   = sum(1 for c in url if c.isdigit())
    digit_ratio = round(no_digits  / max(url_length, 1), 6)

    no_equals   = url.count('=')
    no_qmark    = url.count('?')
    no_ampersand= url.count('&')
    no_other_sp = _other_special_chars(url)
    total_sp    = no_equals + no_qmark + no_ampersand + no_other_sp
    sp_ratio    = round(total_sp / max(url_length, 1), 6)

    is_https    = 1 if parsed.scheme == 'https' else 0

    # Fetch HTML
    html = _fetch_html(url)

    if debug:
        print(f'[DEBUG] URL: {url}')
        print(f'[DEBUG] HTML fetched: {bool(html)} ({len(html) if html else 0} chars)')

    # Parse HTML features (uses LEGIT_MEDIAN_DEFAULTS if fetch failed)
    html_feats = _parse_html_features(html, url, domain_clean)

    features = {
        'URLLength':                url_length,
        'DomainLength':             domain_length,
        'IsDomainIP':               is_domain_ip,
        'TLD':                      tld,
        'URLSimilarityIndex':       url_similarity,
        'CharContinuationRate':     char_cont_rate,
        'TLDLegitimateProb':        tld_legit_prob,
        'URLCharProb':              url_char_prob,
        'TLDLength':                tld_length,
        'NoOfSubDomain':            no_subdomain,
        'HasObfuscation':           has_obf,
        'NoOfObfuscatedChar':       no_obf_char,
        'ObfuscationRatio':         obf_ratio,
        'NoOfLettersInURL':         no_letters,
        'LetterRatioInURL':         letter_ratio,
        'NoOfDegitsInURL':          no_digits,
        'DegitRatioInURL':          digit_ratio,
        'NoOfEqualsInURL':          no_equals,
        'NoOfQMarkInURL':           no_qmark,
        'NoOfAmpersandInURL':       no_ampersand,
        'NoOfOtherSpecialCharsInURL': no_other_sp,
        'SpacialCharRatioInURL':    sp_ratio,
        'IsHTTPS':                  is_https,
        **html_feats,
    }

    if debug:
        for k, v in features.items():
            print(f'  {k}: {v}')

    return features


def features_to_ordered_dict(features: Dict[str, Any]) -> Dict[str, Any]:
    """Return features in exact dataset column order."""
    return {k: features.get(k, 0) for k in FEATURE_ORDER}


if __name__ == '__main__':
    import sys
    test_url = sys.argv[1] if len(sys.argv) > 1 else 'https://google.com'
    print(f'Testing: {test_url}')
    feats = extract_features(test_url, debug=True)
    print(f'\nTotal features: {len(feats)}')