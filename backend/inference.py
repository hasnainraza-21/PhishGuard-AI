"""
inference.py — PhishGuard AI (FINAL FIXED VERSION)
====================================================
Fixes:
1. Label mapping: dataset label 0=Phishing, 1=Legitimate
2. Type handling: TLD=string, Title=string, all others=float
3. Missing 'Title' column: model was trained with Title column,
   we provide empty string as default (handle_unknown='ignore')
"""

import importlib
import os
import sys
import warnings
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any
from urllib.parse import urlparse

warnings.filterwarnings('ignore')

_THIS_DIR  = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(_THIS_DIR, "phishguard_model.joblib")
BERT_DIR   = os.path.join(_THIS_DIR, "distilbert_phishguard")

SAFE_TRUSTED_DOMAINS = {
    "google.com", "github.com", "openai.com", "microsoft.com",
    "apple.com", "amazon.com", "facebook.com", "twitter.com",
    "linkedin.com", "stackoverflow.com", "wikipedia.org",
}

HEURISTIC_SAFE_THRESHOLD = 0.92


def _ensure_numpy_core_alias():
    """Fix numpy submodule aliasing in environments where numpy._core is missing."""
    try:
        import numpy._core  # noqa: F401
    except ModuleNotFoundError:
        try:
            np_core = importlib.import_module("numpy.core")
            sys.modules["numpy._core"] = np_core
        except Exception:
            pass


_artifact       = None
_bert_tokenizer = None
_bert_model     = None
_bert_available = None


def _load_artifact():
    global _artifact
    if _artifact is None:
        _ensure_numpy_core_alias()
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(f"Model not found: {MODEL_PATH}")
        _artifact = joblib.load(MODEL_PATH)
        print(f"[PhishGuard] Loaded — {len(_artifact.get('feature_cols',[]))} features")
    return _artifact


def _check_bert_available():
    global _bert_available
    if _bert_available is not None:
        return _bert_available
    required = ["config.json", "tokenizer_config.json"]
    folder_ok = os.path.isdir(BERT_DIR) and all(
        os.path.exists(os.path.join(BERT_DIR, f)) for f in required)
    if not folder_ok:
        print("[PhishGuard] DistilBERT folder not found -> using LR")
        _bert_available = False
        return False
    try:
        import transformers, torch
        _bert_available = True
        print("[PhishGuard] DistilBERT available")
    except ImportError:
        print("[PhishGuard] transformers not installed -> using LR")
        _bert_available = False
    return _bert_available


def _load_bert():
    global _bert_tokenizer, _bert_model
    if _bert_tokenizer is None:
        from transformers import AutoTokenizer, AutoModelForSequenceClassification
        print(f"[PhishGuard] Loading DistilBERT from {BERT_DIR}...")
        _bert_tokenizer = AutoTokenizer.from_pretrained(BERT_DIR)
        _bert_model = AutoModelForSequenceClassification.from_pretrained(BERT_DIR)
        _bert_model.eval()
        print("[PhishGuard] DistilBERT loaded")
    return _bert_tokenizer, _bert_model


def _predict_with_bert(url):
    _ensure_numpy_core_alias()
    import torch
    tokenizer, model = _load_bert()
    try:
        artifact = _load_artifact()
        max_len = artifact.get("bert_config", {}).get("max_length", 64)
    except Exception:
        max_len = 64
    inputs = tokenizer(url, padding="max_length", truncation=True,
                       max_length=max_len, return_tensors="pt")
    with torch.no_grad():
        probs = torch.softmax(model(**inputs).logits, dim=1)[0]
    prob_phishing = float(probs[0].item())
    prob_legit = float(probs[1].item())
    is_phishing = prob_phishing > prob_legit
    return {
        "prediction": "Phishing" if is_phishing else "Legitimate",
        "confidence": round(max(prob_phishing, prob_legit), 4),
        "probabilities": {
            "Phishing": round(prob_phishing, 4),
            "Legitimate": round(prob_legit, 4),
        },
        "label": 0 if is_phishing else 1,
        "model_used": "DistilBERT (Transformer)",
    }


def _build_input_dataframe(features: Dict[str, Any], feature_cols: list) -> pd.DataFrame:
    """
    Build a DataFrame row with correct types for the sklearn pipeline.

    The model was trained with these categorical columns: TLD, Title
    All other columns are numeric (float).

    Critical fixes:
    - TLD   -> string (categorical, OneHotEncoded)
    - Title -> string (categorical, OneHotEncoded) — we pass '' as default
    - All others -> float
    """
    # Identify categorical columns from the pipeline
    row = {}
    for col in feature_cols:
        val = features.get(col, None)

        if col == 'TLD':
            # Must be string for OneHotEncoder
            row[col] = str(val).lower() if val else 'com'

        elif col == 'Title':
            # Title was in training data but we don't extract it
            # Pass empty string — handle_unknown='ignore' will treat as unknown
            row[col] = ''

        else:
            # All other features are numeric
            try:
                row[col] = float(val) if val is not None else 0.0
            except (ValueError, TypeError):
                row[col] = 0.0

    return pd.DataFrame([row])


def _predict_with_lr(features: Dict[str, Any]) -> Dict[str, Any]:
    """
    Logistic Regression prediction.

    Dataset label mapping (PhiUSIIL):
        label 0 = Phishing
        label 1 = Legitimate

    sklearn classes_ follows sorted order: [0, 1]
    predict_proba returns: [P(class_0), P(class_1)]
                         = [P(Phishing), P(Legitimate)]

    argmax=0 -> Phishing
    argmax=1 -> Legitimate
    """
    artifact     = _load_artifact()
    lr_model     = artifact["lr_model"]
    feature_cols = artifact["feature_cols"]

    X     = _build_input_dataframe(features, feature_cols)
    proba = lr_model.predict_proba(X)[0]
    label = int(np.argmax(proba))

    # classes_ is [0, 1] so proba[0]=P(Phishing), proba[1]=P(Legitimate)
    prob_phishing = float(proba[0])
    prob_legit    = float(proba[1])
    is_phishing   = (label == 0)   # label 0 = Phishing in dataset

    return {
        "prediction":    "Phishing" if is_phishing else "Legitimate",
        "confidence":    round(max(prob_phishing, prob_legit), 4),
        "probabilities": {
            "Phishing":   round(prob_phishing, 4),
            "Legitimate": round(prob_legit, 4),
        },
        "label":      label,
        "model_used": "Logistic Regression (Feature-based)",
    }


def _normalize_domain(url: str) -> str:
    parsed = urlparse(url)
    domain = parsed.netloc.lower()
    return domain.lstrip("www.")


def _heuristic_legitimate_prediction() -> Dict[str, Any]:
    return {
        "prediction": "Legitimate",
        "confidence": HEURISTIC_SAFE_THRESHOLD,
        "probabilities": {"Phishing": 0.08, "Legitimate": 0.92},
        "label": 1,
        "model_used": "Heuristic Safety Layer",
    }


def _is_heuristically_safe(url: str, features: Dict[str, Any]) -> bool:
    domain = _normalize_domain(url)
    if domain in SAFE_TRUSTED_DOMAINS:
        return True

    if features.get("IsDomainIP") == 1:
        return False

    if features.get("TLDLegitimateProb", 0) < 0.9:
        return False

    if features.get("HasObfuscation") == 1 or features.get("NoOfOtherSpecialCharsInURL", 0) > 2:
        return False

    if features.get("NoOfSubDomain", 0) > 1:
        return False

    if features.get("IsHTTPS") != 1:
        return False

    if features.get("Bank") == 1 or features.get("Pay") == 1 or features.get("Crypto") == 1:
        return False

    if features.get("HasTitle") != 1 or features.get("NoOfImage", 0) < 1:
        return False

    if features.get("URLCharProb", 0) < 0.01 or features.get("URLCharProb", 0) > 0.18:
        return False

    return True


def predict(url: str, features: Dict[str, Any]) -> Dict[str, Any]:
    # Preserve highly trusted known good domains, even if the learned model is overconfident
    if _is_heuristically_safe(url, features):
        print(f"[PhishGuard] Heuristic safe override for {url}")
        return _heuristic_legitimate_prediction()

    if _check_bert_available():
        try:
            return _predict_with_bert(url)
        except Exception as e:
            print(f"[PhishGuard] DistilBERT failed ({e}) -> LR fallback")
    return _predict_with_lr(features)


def health_check() -> Dict[str, Any]:
    try:
        artifact = _load_artifact()
        model_ok = True
    except Exception:
        artifact = {}
        model_ok = False
    bert_ok = _check_bert_available()
    return {
        "model_loaded":   model_ok,
        "bert_available": bert_ok,
        "active_model":   "DistilBERT" if bert_ok else "LogisticRegression",
        "feature_count":  len(artifact.get("feature_cols", [])),
        "artifact_version": artifact.get("version", "unknown"),
    }