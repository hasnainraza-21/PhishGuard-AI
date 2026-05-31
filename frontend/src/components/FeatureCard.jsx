import { useState } from "react";

export const CAT_COLOR = {
  "URL Structure": "#6366f1", "URL Analysis": "#8b5cf6", "Obfuscation": "#ef4444",
  "Char Stats": "#f59e0b", "Special Chars": "#f97316", "Security": "#10b981",
  "Page Content": "#06b4d4", "Behavior": "#ec4899", "Keywords": "#84cc16", "Links": "#64748b",
};
export const FEAT_META = {
  // The feature mappings are intentionally aligned with the PhishGuard dataset.
  // Only the keys used by the frontend are needed for category metadata and risk rules.
  URLLength: { cat: "URL Structure", desc: "Total URL character count", risk: v => v > 75 },
  DomainLength: { cat: "URL Structure", desc: "Domain name length", risk: v => v > 30 },
  IsDomainIP: { cat: "URL Structure", desc: "Is domain an IP address", risk: v => v === 1 },
  TLD: { cat: "URL Structure", desc: "Top-level domain", risk: () => false },
  TLDLength: { cat: "URL Structure", desc: "TLD character length", risk: v => v > 5 },
  NoOfSubDomain: { cat: "URL Structure", desc: "Number of subdomains", risk: v => v > 2 },
  URLSimilarityIndex: { cat: "URL Analysis", desc: "Domain overlap in URL", risk: v => v < 0.3 },
  CharContinuationRate: { cat: "URL Analysis", desc: "Repeated character ratio", risk: v => v > 0.1 },
  TLDLegitimateProb: { cat: "URL Analysis", desc: "TLD legitimacy score", risk: v => v < 0.4 },
  URLCharProb: { cat: "URL Analysis", desc: "URL letter frequency score", risk: v => v < 0.05 },
  HasObfuscation: { cat: "Obfuscation", desc: "Encoded URL characters", risk: v => v === 1 },
  NoOfObfuscatedChar: { cat: "Obfuscation", desc: "Count of %XX chars", risk: v => v > 3 },
  ObfuscationRatio: { cat: "Obfuscation", desc: "Encoded char ratio", risk: v => v > 0.05 },
  NoOfLettersInURL: { cat: "Char Stats", desc: "Letters in URL", risk: () => false },
  LetterRatioInURL: { cat: "Char Stats", desc: "Letter density", risk: v => v < 0.4 },
  NoOfDegitsInURL: { cat: "Char Stats", desc: "Digits in URL", risk: v => v > 5 },
  DegitRatioInURL: { cat: "Char Stats", desc: "Digit density", risk: v => v > 0.2 },
  NoOfEqualsInURL: { cat: "Special Chars", desc: "Equal signs count", risk: v => v > 1 },
  NoOfQMarkInURL: { cat: "Special Chars", desc: "Query parameters", risk: v => v > 2 },
  NoOfAmpersandInURL: { cat: "Special Chars", desc: "Ampersands count", risk: v => v > 2 },
  NoOfOtherSpecialCharsInURL: { cat: "Special Chars", desc: "Other special characters", risk: v => v > 4 },
  SpacialCharRatioInURL: { cat: "Special Chars", desc: "Special char ratio", risk: v => v > 0.1 },
  IsHTTPS: { cat: "Security", desc: "Secure HTTPS protocol", risk: v => v === 0 },
  HasFavicon: { cat: "Security", desc: "Favicon presence", risk: v => v === 0 },
  Robots: { cat: "Security", desc: "Robots policy present", risk: v => v === 1 },
  HasExternalFormSubmit: { cat: "Security", desc: "External form submission", risk: v => v === 1 },
  HasHiddenFields: { cat: "Security", desc: "Hidden form fields", risk: v => v === 1 },
  HasPasswordField: { cat: "Security", desc: "Password field present", risk: v => v === 1 },
  LineOfCode: { cat: "Page Content", desc: "Page size / complexity", risk: v => v < 30 },
  LargestLineLength: { cat: "Page Content", desc: "Longest HTML line", risk: v => v > 4000 },
  HasTitle: { cat: "Page Content", desc: "Page title detected", risk: v => v === 0 },
  DomainTitleMatchScore: { cat: "Page Content", desc: "Domain/title similarity", risk: v => v < 0.25 },
  URLTitleMatchScore: { cat: "Page Content", desc: "URL/title similarity", risk: v => v < 0.25 },
  IsResponsive: { cat: "Page Content", desc: "Responsive viewport", risk: v => v === 0 },
  HasDescription: { cat: "Page Content", desc: "Meta description present", risk: v => v === 0 },
  HasCopyrightInfo: { cat: "Page Content", desc: "Copyright footer", risk: v => v === 0 },
  NoOfImage: { cat: "Page Content", desc: "Images on page", risk: v => v < 2 },
  NoOfCSS: { cat: "Page Content", desc: "Stylesheets found", risk: v => v < 2 },
  NoOfJS: { cat: "Page Content", desc: "Script count", risk: v => v < 2 },
  NoOfURLRedirect: { cat: "Behavior", desc: "URL redirects count", risk: v => v > 2 },
  NoOfSelfRedirect: { cat: "Behavior", desc: "Self redirects count", risk: v => v > 2 },
  NoOfPopup: { cat: "Behavior", desc: "Pop-ups found", risk: v => v > 0 },
  NoOfiFrame: { cat: "Behavior", desc: "iFrame count", risk: v => v > 1 },
  HasSocialNet: { cat: "Behavior", desc: "Social network references", risk: () => false },
  HasSubmitButton: { cat: "Behavior", desc: "Submit buttons found", risk: () => false },
  Bank: { cat: "Keywords", desc: "Banking keywords", risk: v => v === 1 },
  Pay: { cat: "Keywords", desc: "Payment keywords", risk: v => v === 1 },
  Crypto: { cat: "Keywords", desc: "Cryptocurrency keywords", risk: v => v === 1 },
  NoOfSelfRef: { cat: "Links", desc: "Internal links count", risk: v => v < 4 },
  NoOfEmptyRef: { cat: "Links", desc: "Empty or javascript links", risk: v => v > 1 },
  NoOfExternalRef: { cat: "Links", desc: "External links count", risk: v => v < 2 },
};

export default function FeatureCard({ name, value, idx }) {
  const meta = FEAT_META[name] || { cat: "Other", desc: name, risk: () => false };
  const risky = meta.risk(value);
  const color = risky ? "#ef4444" : (CAT_COLOR[meta.cat] || "#64748b");
  const fmtV = v => (typeof v === "number" ? (Number.isInteger(v) ? v : v.toFixed(4)) : String(v));
  return (
    <div style={{
      background: "rgba(15,23,42,0.92)",
      border: `1px solid ${risky ? "rgba(239,68,68,0.28)" : "rgba(255,255,255,0.08)"}`,
      borderRadius: 18, padding: "16px 18px", position: "relative", overflow: "hidden",
      animation: `fadeUp 0.4s ease ${idx * 0.02}s both`,
      transition: "transform 0.25s ease, box-shadow 0.25s ease",
      boxShadow: "0 24px 80px rgba(0,0,0,0.18)",
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, width: 4, height: "100%", background: color, borderRadius: "4px 0 0 4px" }} />
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at top left, ${color}11, transparent 40%)`, pointerEvents: "none" }} />
      <div style={{ position: "relative", paddingLeft: 8, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>
            {name}
          </div>
          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.65)", marginBottom: 10, lineHeight: 1.5 }}>
            {meta.desc}
          </div>
          <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 999, background: `${color}20`, color, fontWeight: 700, letterSpacing: "0.05em" }}>
            {meta.cat}
          </span>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: risky ? "#ef4444" : "#ffffff", fontFamily: "'Space Mono', monospace" }}>
            {fmtV(value)}
          </div>
          {risky && <div style={{ fontSize: 11, color: "#fca5a5", marginTop: 6 }}>⚠ Risk</div>}
        </div>
      </div>
    </div>
  );
}
