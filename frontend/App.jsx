import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import Particles from "./components/Particles";
import HexGrid from "./components/HexGrid";
import GlowOrbs from "./components/GlowOrbs";
import Globe3D from "./components/Globe";
import ConfidenceArc from "./components/ConfidenceArc";
import ProbBar from "./components/ProbBar";
import FeatureCard, { FEATURE_META, CAT_COLOR } from "./components/FeatureCard";

const API_BASE = "http://127.0.0.1:8000";
const SCAN_STEPS = [
  { icon: "🔗", label: "URL Structure Analysis", desc: "Inspect host, path, subdomains, and obfuscation patterns." },
  { icon: "🌐", label: "Domain & Reputation Check", desc: "Validate TLD trust, redirects, and external resources." },
  { icon: "🧠", label: "Content & ML Analysis", desc: "Scan page metadata, forms and run AI inference." },
  { icon: "✅", label: "AI Final Verdict", desc: "Aggregate signals and deliver a confidence score." },
];
const FEATURE_CATEGORIES = ["All", "URL Structure", "URL Analysis", "Obfuscation", "Char Stats", "Special Chars", "Security", "Page Content", "Behavior", "Keywords", "Links"];

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(-1);
  const [showFeatures, setShowFeatures] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  const [inputFocused, setInputFocused] = useState(false);
  const resultRef = useRef(null);

  const STEPS = ["Resolving URL", "Extracting 52 features", "Running AI model", "Generating report"];

  const analyze = async () => {
    if (!url.trim() || loading) return;
    setLoading(true); setResult(null); setError(null); setStep(0);
    try {
      for (let i = 0; i < 3; i++) {
        await new Promise(r => setTimeout(r, 500));
        setStep(i + 1);
      }
      const res = await fetch(`${API_BASE}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.detail || "Analysis failed");
      }
      const data = await res.json();
      setResult(data);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setStep(-1);
    }
  };

  const isPhishing = result?.prediction === "Phishing";
  const riskCount = useMemo(() => {
    if (!result?.features) return 0;
    return Object.entries(result.features).reduce((count, [key, value]) => {
      const meta = FEATURE_META[key];
      return count + (meta && meta.risk(value) ? 1 : 0);
    }, 0);
  }, [result]);

  const filteredFeatures = useMemo(() => {
    if (!result?.features) return [];
    return Object.entries(result.features).filter(
      ([key]) => activeCat === "All" || FEATURE_META[key]?.cat === activeCat
    );
  }, [result, activeCat]);

  return (
    <div style={{ minHeight: "100vh", background: "#050818", color: "white", overflowX: "hidden", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        html,body,#root{min-height:100%}
        body{background:#050818;color:#fff;font-family:'Space Mono',monospace;overflow-x:hidden}
        ::-webkit-scrollbar{width:6px}
        ::-webkit-scrollbar-track{background:#050818}
        ::-webkit-scrollbar-thumb{background:rgba(99,102,241,0.4);border-radius:999px}
        @keyframes orbFloat1{0%,100%{transform:translate(0,0)}50%{transform:translate(40px,30px)}}
        @keyframes orbFloat2{0%,100%{transform:translate(0,0)}50%{transform:translate(-30px,-40px)}}
        @keyframes orbFloat3{0%,100%{transform:translate(0,0)}50%{transform:translate(20px,-20px)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.55}}
        @keyframes scanline{0%{transform:translateY(-100%)}100%{transform:translateY(100vh)}}
        @keyframes resultReveal{from{opacity:0;transform:translateY(28px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes cardGlow{to{transform:scale(1.02);box-shadow:0 0 60px rgba(99,102,241,0.18),0 0 120px rgba(99,102,241,0.08)}}
        .glow-hover{transition:transform 0.25s ease, box-shadow 0.25s ease}
        .glow-hover:hover{transform:translateY(-4px);box-shadow:0 0 38px rgba(99,102,241,0.18),0 0 80px rgba(99,102,241,0.08);}
        .glass-panel{background:rgba(255,255,255,0.04);backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,0.08);box-shadow:0 24px 90px rgba(0,0,0,0.2);border-radius:28px}
        .accent-text{color:#c7d2fe}
        .secondary-text{color:rgba(255,255,255,0.68)}
        .accent-ring{border-radius:999px;background:linear-gradient(90deg,rgba(56,189,248,0.12),rgba(59,130,246,0.12),rgba(129,140,248,0.12));}
        .step-node{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);box-shadow:0 0 18px rgba(56,189,248,0.08)}
        .step-line{flex:1;height:2px;background:rgba(255,255,255,0.1);border-radius:999px}
        @media (max-width: 880px){.scan-flow{flex-direction:column;gap:16px}.step-line{width:100%;height:2px}.step-row{flex-direction:column;align-items:flex-start}}
        @media (max-width: 640px){.headline{font-size:clamp(2.6rem,8vw,3.5rem)} .subheadline{font-size:16px} .step-node{width:42px;height:42px;font-size:16px}}
      `}</style>

      {/* 3D Backgrounds */}
      <GlowOrbs />
      <HexGrid />
      <Particles />
      <Globe3D />

      {/* Scanline effect */}
      <div style={{
        position: "fixed", top: 0, left: 0, width: "100%", height: "4px",
        background: "linear-gradient(transparent, rgba(99,102,241,0.15), transparent)",
        animation: "scanline 8s linear infinite", zIndex: 1, pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 2 }}>
        {/* ── NAVBAR ── */}
        <nav style={{
          padding: "0 32px", height: 64,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          borderBottom: "1px solid rgba(255,255,255,0.06)",
          background: "rgba(5,8,24,0.8)", backdropFilter: "blur(16px)",
          position: "sticky", top: 0, zIndex: 50,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, boxShadow: "0 0 20px rgba(99,102,241,0.5)",
            }}>🛡</div>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, letterSpacing: "0.02em" }}>
                PhishGuard <span style={{ background: "linear-gradient(90deg,#6366f1,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  AI
                </span>
              </div>
              <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", letterSpacing: "0.15em" }}>
                THREAT INTELLIGENCE SYSTEM
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {["52 Features", "DistilBERT", "Real-time"].map(t => (
              <span key={t} style={{
                fontSize: 10, padding: "4px 10px", borderRadius: 99,
                border: "1px solid rgba(99,102,241,0.3)", color: "rgba(255,255,255,0.5)",
                background: "rgba(99,102,241,0.08)", letterSpacing: "0.05em",
              }}>{t}</span>
            ))}
          </div>
        </nav>

        <main style={{ maxWidth: 960, margin: "0 auto", padding: "60px 24px 80px" }}>
          {/* ── HERO ── */}
          <div style={{ textAlign: "center", marginBottom: 56, animation: "fadeUp 0.7s ease" }}>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "5px 16px", borderRadius: 99, marginBottom: 24,
              border: "1px solid rgba(99,102,241,0.35)",
              background: "rgba(99,102,241,0.1)", fontSize: 11, color: "#a78bfa",
              letterSpacing: "0.12em",
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981", display: "inline-block", animation: "pulse 2s ease infinite" }} />
              SYSTEM ONLINE · THREAT DETECTION ACTIVE
            </div>
            <h1 style={{
              fontFamily: "'Syne',sans-serif", fontWeight: 800,
              fontSize: "clamp(3rem,6vw,4.5rem)", lineHeight: 1.1, marginBottom: 20,
              background: "linear-gradient(135deg, #fff 30%, #a78bfa 70%, #6366f1)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              textShadow: "0 0 40px rgba(99,102,241,0.5)",
            }}>
              Detect Phishing URLs<br />Before They Strike
            </h1>
            <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 18, maxWidth: 520, margin: "0 auto", lineHeight: 1.7, fontWeight: 400 }}>
              Deep learning AI analyzes 52 structural, behavioral, and content features to classify any URL as safe or malicious — in under 3 seconds.
            </p>
          </div>

          {/* ── INPUT CARD ── */}
          <div className="glow-hover" style={{
            background: "rgba(255,255,255,0.03)", backdropFilter: "blur(20px)",
            border: inputFocused ? "1px solid rgba(99,102,241,0.7)" : "1px solid rgba(255,255,255,0.08)",
            borderRadius: 20, padding: 28, marginBottom: 28,
            boxShadow: inputFocused ? "0 0 40px rgba(99,102,241,0.2), inset 0 0 40px rgba(99,102,241,0.03)" : "0 4px 40px rgba(0,0,0,0.4)",
            transition: "all 0.35s ease",
            animation: inputFocused ? "borderGlow 2s ease infinite" : "none",
          }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 260, position: "relative" }}>
                <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", fontSize: 14, opacity: 0.4 }}>
                  🔗
                </span>
                <input
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && analyze()}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Paste any URL to analyze..."
                  style={{
                    width: "100%", padding: "15px 16px 15px 44px",
                    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 12, color: "white", fontSize: 14, fontFamily: "'Space Mono',monospace",
                    transition: "all 0.2s",
                  }}
                />
              </div>
              <button
                onClick={analyze}
                disabled={loading || !url.trim()}
                style={{
                  padding: "15px 32px", borderRadius: 12, border: "none", cursor: loading ? "not-allowed" : "pointer",
                  background: loading ? "rgba(99,102,241,0.3)" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
                  color: "white", fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14,
                  letterSpacing: "0.05em", whiteSpace: "nowrap",
                  boxShadow: loading ? "none" : "0 0 30px rgba(99,102,241,0.5), 0 4px 20px rgba(0,0,0,0.3)",
                  transition: "all 0.2s", display: "flex", alignItems: "center", gap: 8,
                }}
              >
                {loading
                  ? <><div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} /> Scanning...</>
                  : <>Analyze URL</>}
              </button>
            </div>

            {/* Sample URLs */}
            <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.25)" }}>Try:</span>
              {[
                ["https://google.com", "✓"],
                ["https://github.com", "✓"],
                ["http://192.168.1.1/login", "✗"],
                ["http://paypa1-secure.xyz/verify", "✗"]
              ].map(([u, s]) => (
                <button
                  key={u}
                  onClick={() => setUrl(u)}
                  style={{
                    padding: "4px 12px", borderRadius: 99, fontSize: 11,
                    border: `1px solid ${s === "✓" ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
                    background: s === "✓" ? "rgba(16,185,129,0.07)" : "rgba(239,68,68,0.07)",
                    color: s === "✓" ? "#34d399" : "#f87171", cursor: "pointer",
                    fontFamily: "'Space Mono',monospace", transition: "all 0.2s",
                  }}
                >
                  {s} {u.replace("https://","").replace("http://","").slice(0, 22)}
                </button>
              ))}
            </div>

            {/* Step progress */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="glass-panel"
                style={{ marginTop: 20, padding: 18 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", letterSpacing: "0.15em" }}>DEEP SCAN</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "white" }}>Premium threat sequencing</div>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 999, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#38bdf8", animation: "pulse 1.6s ease infinite" }} />
                    <span style={{ fontSize: 12, color: "#c7d2fe", fontWeight: 700 }}>Stage {step + 1} of 4</span>
                  </div>
                </div>
                <div className="scan-flow" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  {SCAN_STEPS.map((item, index) => (
                    <React.Fragment key={item.label}>
                      <div className="step-row" style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 180, flex: 1 }}>
                        <div className="step-node" style={{
                          background: index === step ? "linear-gradient(135deg,#6366f1,#22d3ee)" : "rgba(255,255,255,0.06)",
                          border: index <= step ? "1px solid rgba(56,189,248,0.45)" : "1px solid rgba(255,255,255,0.08)",
                          color: index === step ? "white" : "rgba(255,255,255,0.85)"
                        }}>
                          {item.icon}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 700, color: index === step ? "white" : "rgba(255,255,255,0.8)" }}>{item.label}</div>
                          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>{item.desc}</div>
                        </div>
                      </div>
                      {index < SCAN_STEPS.length - 1 && <div className="step-line" style={{ background: index < step ? "#38bdf8" : "rgba(255,255,255,0.08)" }} />}
                    </React.Fragment>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* ── ERROR ── */}
          {error && (
            <div style={{
              background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.35)",
              borderRadius: 12, padding: "14px 18px", marginBottom: 20,
              color: "#fca5a5", fontSize: 13, animation: "fadeUp 0.4s ease",
            }}>⚠ {error}</div>
          )}

          {/* ── RESULT ── */}
          {result && (
            <div ref={resultRef} style={{ animation: "resultReveal 0.6s cubic-bezier(.34,1.56,.64,1)" }}>
              {/* Main verdict */}
              <div className="glow-hover" style={{
                background: isPhishing ? "rgba(239,68,68,0.06)" : "rgba(16,185,129,0.06)",
                border: `1px solid ${isPhishing ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}`,
                borderRadius: 20, padding: "36px 28px", marginBottom: 20,
                boxShadow: isPhishing ? "0 0 60px rgba(239,68,68,0.1), inset 0 0 60px rgba(239,68,68,0.03)"
                                      : "0 0 60px rgba(16,185,129,0.1), inset 0 0 60px rgba(16,185,129,0.03)",
              }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 32, alignItems: "center", justifyContent: "center" }}>
                  <ConfidenceArc value={Math.round(result.confidence * 100)} isPhishing={isPhishing} />
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", letterSpacing: "0.15em", marginBottom: 8 }}>
                      THREAT ASSESSMENT
                    </div>
                    <div style={{
                      fontFamily: "'Syne',sans-serif", fontWeight: 800,
                      fontSize: "clamp(1.8rem,4vw,2.6rem)", lineHeight: 1,
                      color: isPhishing ? "#ef4444" : "#10b981",
                      textShadow: isPhishing ? "0 0 30px rgba(239,68,68,0.5)" : "0 0 30px rgba(16,185,129,0.5)",
                      marginBottom: 10,
                    }}>
                      {isPhishing ? "⚠ PHISHING" : "✅ LEGITIMATE"}
                    </div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", wordBreak: "break-all", marginBottom: 16, fontFamily: "'Space Mono',monospace" }}>
                      {result.url}
                    </div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>
                      Model: <span style={{ color: "#a78bfa" }}>{result.model_used || "AI Classifier"}</span>
                      {" · "}Scan time: <span style={{ color: "#a78bfa" }}>{result.processing_time_ms}ms</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 160 }}>
                    {[ 
                      { label: "FEATURES SCANNED", value: result.feature_count, color: "#6366f1" },
                      { label: "RISK SIGNALS", value: riskCount, color: riskCount > 5 ? "#ef4444" : "#f59e0b" },
                    ].map(s => (
                      <div key={s.label} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "12px 16px", border: "1px solid rgba(255,255,255,0.07)" }}>
                        <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", letterSpacing: "0.12em", marginBottom: 4 }}>{s.label}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: s.color, fontFamily: "'Space Mono',monospace" }}>
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Probability bars */}
                <div style={{ marginTop: 28, maxWidth: 480, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 24 }}>
                  <ProbBar label="Legitimate" value={result.probabilities?.Legitimate || 0} color="#10b981" delay={0} />
                  <ProbBar label="Phishing" value={result.probabilities?.Phishing || 0} color="#ef4444" delay={150} />
                </div>
              </div>

              {/* Quick signals row */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 20 }}>
                {[
                  { label: "HTTPS", ok: result.features?.IsHTTPS === 1, yes: "Secure", no: "Insecure" },
                  { label: "IP Domain", ok: result.features?.IsDomainIP === 0, yes: "Normal", no: "IP Detected" },
                  { label: "Obfuscation", ok: result.features?.HasObfuscation === 0, yes: "None", no: "Detected" },
                  { label: "Social Links", ok: result.features?.HasSocialNet === 1, yes: "Present", no: "Absent" },
                  { label: "Copyright", ok: result.features?.HasCopyrightInfo === 1, yes: "Present", no: "Missing" },
                  { label: "Ext. Form", ok: result.features?.HasExternalFormSubmit === 0, yes: "Safe", no: "Unsafe" },
                ].map(sig => (
                  <div key={sig.label} style={{
                    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 10, padding: "12px 14px", textAlign: "center",
                  }}>
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", letterSpacing: "0.1em", marginBottom: 6 }}>
                      {sig.label}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: sig.ok ? "#10b981" : "#ef4444" }}>
                      {sig.ok ? `✓ ${sig.yes}` : `✗ ${sig.no}`}
                    </div>
                  </div>
                ))}
              </div>

              {/* Warning banner */}
              {isPhishing && (
                <div style={{
                  background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)",
                  borderRadius: 12, padding: "16px 20px", marginBottom: 20,
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  <span style={{ fontSize: 28 }}>🚨</span>
                  <div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, color: "#ef4444", marginBottom: 4 }}>
                      Threat Detected — Do Not Proceed
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
                      This URL exhibits {riskCount} suspicious signals consistent with phishing attacks. Do not enter credentials or personal information.
                    </div>
                  </div>
                </div>
              )}

              {/* Feature grid toggle */}
              <div style={{ marginBottom: 20 }}>
                <button
                  onClick={() => setShowFeatures(!showFeatures)}
                  style={{
                    width: "100%", padding: "14px 20px",
                    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 12, color: "rgba(255,255,255,0.6)", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    fontFamily: "'Syne',sans-serif", fontSize: 13, fontWeight: 600,
                    transition: "all 0.2s",
                  }}
                >
                  <span>🔬 View All {result.feature_count} Extracted Features</span>
                  <span style={{ transform: showFeatures ? "rotate(180deg)" : "none", transition: "transform 0.3s", fontSize: 16 }}>▼</span>
                </button>

                {showFeatures && (
                  <div style={{ marginTop: 12, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 16, padding: 20 }}>
                    {/* Category filters */}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
                      {["All","URL Structure","URL Analysis","Obfuscation","Char Stats","Special Chars","Security","Page Content","Behavior","Keywords","Links"].map(cat => (
                        <button key={cat} onClick={() => setActiveCat(cat)} style={{
                          padding: "4px 12px", borderRadius: 99, fontSize: 10, cursor: "pointer",
                          border: `1px solid ${activeCat === cat ? (CAT_COLOR[cat] || "#6366f1") : "rgba(255,255,255,0.1)"}`,
                          background: activeCat === cat ? `${CAT_COLOR[cat] || "#6366f1"}22` : "transparent",
                          color: activeCat === cat ? (CAT_COLOR[cat] || "#a78bfa") : "rgba(255,255,255,0.4)",
                          fontFamily: "'Space Mono',monospace", transition: "all 0.2s",
                        }}>{cat}</button>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 8, maxHeight: 520, overflowY: "auto" }}>
                      {filteredFeatures.map(([k, v], i) => (
                        <FeatureCard key={k} name={k} value={v} idx={i} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── HOW IT WORKS ── */}
          {!result && !loading && (
            <div style={{ marginTop: 60, animation: "fadeUp 1s ease" }}>
              <div style={{ textAlign: "center", marginBottom: 28 }}>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", letterSpacing: "0.15em", marginBottom: 8 }}>METHODOLOGY</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 22 }}>How the AI Analyzes URLs</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
                {[
                  { icon: "🔗", title: "URL Parsing", desc: "Extracts length, subdomains, obfuscation patterns, special characters, and other structural metrics." },
                  { icon: "🌐", title: "HTML Analysis", desc: "Fetches the page and scans for tags (title, robots, viewport), forms, images, links, and hidden fields." },
                  { icon: "🔍", title: "Behavior Detection", desc: "Identifies scripts, pop-ups, redirects, iframes, and external resources for suspicious patterns." },
                  { icon: "🤖", title: "Transformer AI", desc: "A DistilBERT model (fine-tuned on 235K URLs) classifies the URL, with probabilities for phishing vs legitimate." },
                ].map((item, i) => (
                  <div key={i} style={{
                    background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
                    borderRadius: 14, padding: "20px 18px",
                    transition: "transform 0.2s, box-shadow 0.2s",
                    animation: `fadeUp 0.6s ease ${i * 0.1}s both`,
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "0 12px 40px rgba(99,102,241,0.15)"; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "none"; }}
                  >
                    <div style={{ fontSize: 28, marginBottom: 12 }}>{item.icon}</div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
                      {item.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        {/* ── FOOTER ── */}
        <footer style={{ borderTop: "1px solid rgba(255,255,255,0.05)", padding: "20px 32px", textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 11, letterSpacing: "0.05em" }}>
          PhishGuard AI · DistilBERT + Logistic Regression · Trained on PhiUSIIL (235K URLs) · 52 ML Features
        </footer>
      </div>
    </div>
  );
}
