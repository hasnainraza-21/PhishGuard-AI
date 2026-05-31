import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import Particles from "./components/Particles";
import HexGrid from "./components/HexGrid";
import GlowOrbs from "./components/GlowOrbs";
import Globe3D from "./components/Globe";
import ConfidenceArc from "./components/ConfidenceArc";
import ProbBar from "./components/ProbBar";
import FeatureCard from "./components/FeatureCard";
import { FEAT_META, CAT_COLOR } from "./featureMeta";

const API_BASE = "http://127.0.0.1:8001";
const SCAN_STEPS = [
  { icon: "🔗", label: "URL Structure Analysis", desc: "Inspect host, path, subdomains, and obfuscation patterns." },
  { icon: "🌐", label: "Domain & Reputation Check", desc: "Validate TLD trust, redirects, and external resources." },
  { icon: "🧠", label: "Content & ML Analysis", desc: "Scan page metadata, forms and run AI inference." },
  { icon: "✅", label: "AI Final Verdict", desc: "Aggregate signals and deliver a confidence score." },
];
const FEATURE_CATEGORIES = ["All", "URL Structure", "URL Analysis", "Obfuscation", "Char Stats", "Special Chars", "Security", "Page Content", "Behavior", "Keywords", "Links"];

// Enhanced Glow Text Component
const GlowText = ({ children, color = "#00ff88", intensity = 1 }) => (
  <span style={{
    background: `linear-gradient(135deg, ${color}, ${color}dd)`,
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    textShadow: `0 0 ${20 * intensity}px ${color}, 0 0 ${40 * intensity}px ${color}44`,
    filter: `drop-shadow(0 0 ${8 * intensity}px ${color})`,
  }}>
    {children}
  </span>
);

// Animated Glyph Component
const GlyphGlow = ({ children, delay = 0 }) => (
  <motion.span
    initial={{ opacity: 0, scale: 0.5 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.5, type: "spring" }}
  >
    {children}
  </motion.span>
);

// Status Indicator
const StatusDot = ({ color = "#00ff88", label = "", pulse = true }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
    <span style={{
      width: 8,
      height: 8,
      borderRadius: "50%",
      background: color,
      boxShadow: `0 0 12px ${color}, inset 0 0 6px rgba(255,255,255,0.3)`,
      animation: pulse ? `pulse 2s ease-in-out infinite` : "none",
    }} />
    {label && <span style={{ fontSize: 10, color: "rgba(255,255,255,0.6)", letterSpacing: "0.1em" }}>{label}</span>}
  </div>
);

export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(-1);
  const [showFeatures, setShowFeatures] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  const [inputFocused, setInputFocused] = useState(false);
  const [glitchText, setGlitchText] = useState(false);
  const resultRef = useRef(null);

  const STEPS = ["Resolving URL", "Extracting 52 features", "Running AI model", "Generating report"];

  // Glitch effect animation trigger
  useEffect(() => {
    const glitchInterval = setInterval(() => {
      setGlitchText(prev => !prev);
    }, 8000);
    return () => clearInterval(glitchInterval);
  }, []);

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
      const meta = FEAT_META[key];
      return count + (meta && meta.risk(value) ? 1 : 0);
    }, 0);
  }, [result]);

  const filteredFeatures = useMemo(() => {
    if (!result?.features) return [];
    return Object.entries(result.features).filter(
      ([key]) => activeCat === "All" || FEAT_META[key]?.cat === activeCat
    );
  }, [result, activeCat]);

  return (
    <div style={{ minHeight: "100vh", background: "#050818", color: "white", overflowX: "hidden", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        html,body,#root{min-height:100%}
        body{background:#050818;color:#fff;font-family:'Space Mono',monospace;overflow-x:hidden}
        ::-webkit-scrollbar{width:8px}
        ::-webkit-scrollbar-track{background:#050818}
        ::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#00ff88,#6366f1);border-radius:999px;box-shadow:0 0 10px rgba(0,255,136,0.3)}
        
        @keyframes orbFloat1{0%,100%{transform:translate(0,0)}50%{transform:translate(40px,30px)}}
        @keyframes orbFloat2{0%,100%{transform:translate(0,0)}50%{transform:translate(-30px,-40px)}}
        @keyframes orbFloat3{0%,100%{transform:translate(0,0)}50%{transform:translate(20px,-20px)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.55}}
        @keyframes scanline{0%{transform:translateY(-100%)}100%{transform:translateY(100vh)}}
        @keyframes resultReveal{from{opacity:0;transform:translateY(28px) scale(0.96)}to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes cardGlow{to{transform:scale(1.02);box-shadow:0 0 60px rgba(99,102,241,0.18),0 0 120px rgba(99,102,241,0.08)}}
        @keyframes glitch{0%{transform:translate(0);text-shadow:0 0 20px #00ff88}2%{transform:translate(-2px,2px);text-shadow:-2px 0 #ff006e, 2px 0 #00ff88}4%{transform:translate(-2px,-2px);text-shadow:2px 0 #ff006e, -2px 0 #00ff88}6%{transform:translate(2px,2px);text-shadow:0 0 20px #00ff88}100%{transform:translate(0);text-shadow:0 0 20px #00ff88}}
        @keyframes neonFlicker{0%,18%{text-shadow:0 0 10px #00ff88,0 0 20px #00ff88,0 0 30px #00ff88}20%{text-shadow:0 0 15px #00ff88}35%,100%{text-shadow:0 0 20px #00ff88,0 0 30px #00ff88,0 0 40px #00ff88}}
        @keyframes borderGlow{0%{box-shadow:0 0 20px rgba(99,102,241,0.2),inset 0 0 20px rgba(99,102,241,0.03)}50%{box-shadow:0 0 40px rgba(99,102,241,0.4),inset 0 0 40px rgba(99,102,241,0.06)}100%{box-shadow:0 0 20px rgba(99,102,241,0.2),inset 0 0 20px rgba(99,102,241,0.03)}}
        @keyframes textGlow{0%{color:#fff;text-shadow:0 0 5px #00ff88,0 0 10px #00ff88}50%{color:#00ff88;text-shadow:0 0 10px #00ff88,0 0 20px #00ff88,0 0 30px #00ff88}100%{color:#fff;text-shadow:0 0 5px #00ff88,0 0 10px #00ff88}}
        @keyframes spin{to{transform:rotate(360deg)}}
        
        .glow-hover{transition:transform 0.25s ease, box-shadow 0.25s ease}
        .glow-hover:hover{transform:translateY(-4px);box-shadow:0 0 38px rgba(99,102,241,0.18),0 0 80px rgba(99,102,241,0.08);}
        .glass-panel{background:rgba(255,255,255,0.04);backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,0.08);box-shadow:0 24px 90px rgba(0,0,0,0.2);border-radius:28px}
        .accent-text{color:#c7d2fe;text-shadow:0 0 10px rgba(99,102,241,0.4)}
        .secondary-text{color:rgba(255,255,255,0.68)}
        .accent-ring{border-radius:999px;background:linear-gradient(90deg,rgba(56,189,248,0.12),rgba(59,130,246,0.12),rgba(129,140,248,0.12));}
        .step-node{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);box-shadow:0 0 18px rgba(56,189,248,0.08)}
        .step-line{flex:1;height:2px;background:rgba(255,255,255,0.1);border-radius:999px}
        
        .premium-btn{
          font-family:'Syne',sans-serif;
          font-weight:700;
          letter-spacing:0.05em;
          transition:all 0.3s cubic-bezier(0.34,1.56,0.64,1);
          position:relative;
          overflow:hidden;
        }
        
        .premium-btn::before{
          content:'';
          position:absolute;
          top:0;
          left:-100%;
          width:100%;
          height:100%;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,0.2),transparent);
          transition:left 0.5s;
          pointer-events:none;
        }
        
        .premium-btn:hover::before{left:100%}
        
        .neon-title{
          font-family:'Syne',sans-serif;
          font-weight:800;
          letter-spacing:0.02em;
          text-shadow:0 0 20px rgba(0,255,136,0.4),0 0 40px rgba(99,102,241,0.3),0 0 60px rgba(0,255,136,0.2);
          filter:drop-shadow(0 0 10px rgba(0,255,136,0.3));
        }
        
        @media (max-width: 880px){
          .scan-flow{flex-direction:column;gap:16px}
          .step-line{width:100%;height:2px}
          .step-row{flex-direction:column;align-items:flex-start}
        }
        
        @media (max-width: 640px){
          .neon-title{font-size:clamp(2rem,6vw,2.6rem)}
          .step-node{width:42px;height:42px;font-size:16px}
        }
      `}</style>

      {/* 3D Backgrounds */}
      <GlowOrbs />
      <HexGrid />
      <Particles />
      <Globe3D />

      {/* Premium Scanline effects */}
      <div style={{
        position: "fixed", top: 0, left: 0, width: "100%", height: "3px",
        background: "linear-gradient(transparent, rgba(0,255,136,0.12), transparent)",
        animation: "scanline 18s linear infinite", zIndex: 1, pointerEvents: "none",
        opacity: 0.35,
      }} />
      
      {/* Secondary scanline */}
      <div style={{
        position: "fixed", top: "50%", left: 0, width: "100%", height: "1px",
        background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.05), transparent)",
        animation: "scanline 24s linear infinite", zIndex: 1, pointerEvents: "none",
        opacity: 0.35,
      }} />

      <div style={{ position: "relative", zIndex: 2 }}>
        {/* ── PREMIUM NAVBAR ── */}
        <nav style={{
          padding: "0 32px", height: 72,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          borderBottom: "1px solid rgba(0,255,136,0.15)",
          background: "rgba(5,8,24,0.85)", backdropFilter: "blur(24px)",
          position: "sticky", top: 0, zIndex: 50,
          boxShadow: "0 8px 32px rgba(0,255,136,0.08), inset 0 1px 0 rgba(0,255,136,0.1)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <motion.div 
              animate={{ boxShadow: "0 0 20px rgba(0,255,136,0.8), 0 0 40px rgba(0,255,136,0.4)" }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{
                width: 44, height: 44, borderRadius: 10,
                background: "linear-gradient(135deg, #00ff88, #6366f1)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 22,
              }}
            >
              🛡
            </motion.div>
            <div>
              <div className="neon-title" style={{ fontSize: 18, letterSpacing: "0.03em" }}>
                PhishGuard <span style={{color:"#00ff88",textShadow:"0 0 20px #00ff88,0 0 40px #00ff88"}}>NEXUS</span>
              </div>
              <div style={{ fontSize: 9, color: "#00ff88", letterSpacing: "0.2em", opacity: 0.7, textShadow: "0 0 10px rgba(0,255,136,0.3)" }}>
                ⚡ QUANTUM THREAT DETECTION
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {[
              { icon: "🧠", text: "52 Features" },
              { icon: "🤖", text: "DistilBERT" },
              { icon: "⚡", text: "Real-time" }
            ].map(({ icon, text }) => (
              <motion.div key={text} whileHover={{ scale: 1.05 }} style={{
                fontSize: 10, padding: "6px 14px", borderRadius: 99,
                border: "1px solid rgba(0,255,136,0.4)", color: "#00ff88",
                background: "rgba(0,255,136,0.08)", letterSpacing: "0.08em",
                textShadow: "0 0 8px rgba(0,255,136,0.5)",
                display: "flex", alignItems: "center", gap: 4,
              }}>
                <span>{icon}</span>{text}
              </motion.div>
            ))}
          </div>
        </nav>

        <main style={{ maxWidth: 1000, margin: "0 auto", padding: "80px 28px 100px" }}>
          {/* ── PREMIUM HERO ── */}
          <div style={{ textAlign: "center", marginBottom: 72, animation: "fadeUp 0.9s ease" }}>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 10,
                padding: "8px 20px", borderRadius: 999, marginBottom: 32,
                border: "1.5px solid rgba(0,255,136,0.5)",
                background: "linear-gradient(135deg, rgba(0,255,136,0.1), rgba(99,102,241,0.05))",
                fontSize: 11, color: "#00ff88",
                letterSpacing: "0.12em",
                textShadow: "0 0 10px rgba(0,255,136,0.4)",
                boxShadow: "0 0 20px rgba(0,255,136,0.2), inset 0 0 20px rgba(0,255,136,0.05)",
              }}
            >
              <StatusDot color="#00ff88" />
              SYSTEM ONLINE · THREAT DETECTION ACTIVE · QUANTUM MODE
            </motion.div>
            
            <h1 className="neon-title" style={{
              fontSize: "clamp(2.8rem,7vw,5rem)", lineHeight: 1.1, marginBottom: 24,
              background: "linear-gradient(135deg, #00ff88 0%, #fff 40%, #6366f1 70%, #00ff88 100%)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              textShadow: "0 0 24px rgba(0,255,136,0.45), 0 0 45px rgba(99,102,241,0.3)",
              filter: "drop-shadow(0 0 12px rgba(0,255,136,0.22))",
            }}>
              Detect Phishing URLs<br />
              <span style={{color:"#00ff88"}}>Before They Strike</span>
            </h1>
            
            <p style={{ 
              color: "rgba(255,255,255,0.75)", fontSize: 16, maxWidth: 580, margin: "0 auto", lineHeight: 1.8, fontWeight: 400,
              textShadow: "0 0 10px rgba(99,102,241,0.2)",
            }}>
              🚀 Advanced deep learning AI analyzes <span style={{color:"#00ff88",fontWeight:700,textShadow:"0 0 10px #00ff88"}}>52 structural</span>, behavioral, and content features to classify any URL as safe or malicious — in under <span style={{color:"#00ff88",fontWeight:700,textShadow:"0 0 10px #00ff88"}}>3 seconds</span>.
            </p>
          </div>

          {/* ── PREMIUM INPUT CARD ── */}
          <motion.div 
            className="glow-hover" 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            style={{
              background: "linear-gradient(135deg, rgba(0,255,136,0.03), rgba(99,102,241,0.02))",
              backdropFilter: "blur(14px)",
              border: inputFocused ? "1.5px solid rgba(0,255,136,0.45)" : "1.5px solid rgba(0,255,136,0.18)",
              borderRadius: 24, padding: 32, marginBottom: 32,
              boxShadow: inputFocused 
                ? "0 0 28px rgba(0,255,136,0.2), 0 0 60px rgba(99,102,241,0.08), inset 0 0 24px rgba(0,255,136,0.04)" 
                : "0 8px 30px rgba(0,255,136,0.06), inset 0 1px 0 rgba(0,255,136,0.08)",
              transition: "all 0.4s cubic-bezier(0.34,1.56,0.64,1)",
              animation: inputFocused ? "borderGlow 2s ease infinite" : "none",
            }}
          >
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ flex: 1, minWidth: 280, position: "relative" }}>
                <span style={{ position: "absolute", left: 18, top: "50%", transform: "translateY(-50%)", fontSize: 16, opacity: 0.6 }}>
                  🔗
                </span>
                <motion.input
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && analyze()}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Paste any URL to analyze..."
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  style={{
                    width: "100%", padding: "16px 18px 16px 50px",
                    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(0,255,136,0.2)",
                    borderRadius: 14, color: "#fff", fontSize: 15, fontFamily: "'JetBrains Mono',monospace",
                    transition: "all 0.3s",
                    boxShadow: inputFocused ? "0 0 20px rgba(0,255,136,0.2), inset 0 0 20px rgba(0,255,136,0.05)" : "none",
                    outline: "none",
                    textShadow: "0 0 10px rgba(0,255,136,0.2)",
                  }}
                />
              </div>
              <motion.button
                onClick={analyze}
                disabled={loading || !url.trim()}
                whileHover={{ scale: 1.08, boxShadow: "0 0 50px rgba(0,255,136,0.6), 0 0 100px rgba(0,255,136,0.3)" }}
                whileTap={{ scale: 0.95 }}
                style={{
                  padding: "16px 36px", borderRadius: 14, border: "none", cursor: loading ? "not-allowed" : "pointer",
                  background: loading ? "rgba(0,255,136,0.2)" : "linear-gradient(135deg, #00ff88, #6366f1)",
                  color: "white", fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 14,
                  letterSpacing: "0.08em", whiteSpace: "nowrap",
                  boxShadow: loading ? "0 0 20px rgba(0,255,136,0.2)" : "0 0 30px rgba(0,255,136,0.5), 0 8px 20px rgba(0,255,136,0.2)",
                  transition: "all 0.3s", display: "flex", alignItems: "center", gap: 8,
                  textShadow: "0 0 10px rgba(0,0,0,0.3)",
                }}
              >
                {loading
                  ? <><div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#00ff88", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} /> SCANNING...</>
                  : <>🔍 ANALYZE NEXUS</>}
              </motion.button>
            </div>

            {/* Sample URLs */}
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
            >
              <span style={{ fontSize: 11, color: "rgba(0,255,136,0.3)", letterSpacing: "0.1em", fontWeight: 700 }}>SAMPLES:</span>
              {[
                ["https://google.com", "✓", "#00ff88"],
                ["https://github.com", "✓", "#00ff88"],
                ["http://192.168.1.1/login", "✗", "#ff1744"],
                ["http://paypa1-secure.xyz/verify", "✗", "#ff1744"]
              ].map(([u, s, color]) => (
                <motion.button
                  key={u}
                  onClick={() => setUrl(u)}
                  whileHover={{ scale: 1.08, boxShadow: `0 0 20px ${color}40` }}
                  style={{
                    padding: "6px 14px", borderRadius: 999, fontSize: 11,
                    border: `1.5px solid ${color}50`,
                    background: `${color}10`,
                    color: color, cursor: "pointer",
                    fontFamily: "'JetBrains Mono',monospace", transition: "all 0.2s",
                    textShadow: `0 0 8px ${color}40`,
                    fontWeight: 600,
                  }}
                >
                  {s} {u.replace("https://","").replace("http://","").slice(0, 20)}
                </motion.button>
              ))}
            </motion.div>

            {/* Step progress */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="glass-panel"
                style={{ marginTop: 24, padding: 20, borderColor: "rgba(0,255,136,0.3)", background: "linear-gradient(135deg, rgba(0,255,136,0.08), rgba(99,102,241,0.04))" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, marginBottom: 18 }}>
                  <div>
                    <div style={{ fontSize: 10, color: "#00ff88", letterSpacing: "0.15em", fontWeight: 700, textShadow: "0 0 8px rgba(0,255,136,0.3)" }}>DEEP SCAN SEQUENCE</div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#00ff88", textShadow: "0 0 10px rgba(0,255,136,0.4)" }}>Premium Threat Analysis</div>
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 16px", borderRadius: 999, background: "rgba(0,255,136,0.1)", border: "1px solid rgba(0,255,136,0.3)" }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#00ff88", animation: "pulse 1.2s ease infinite", boxShadow: "0 0 10px #00ff88" }} />
                    <span style={{ fontSize: 12, color: "#00ff88", fontWeight: 800, textShadow: "0 0 8px rgba(0,255,136,0.4)" }}>Stage {step + 1}/4</span>
                  </div>
                </div>
                <div className="scan-flow" style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                  {SCAN_STEPS.map((item, index) => (
                    <React.Fragment key={item.label}>
                      <motion.div className="step-row" style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 180, flex: 1 }}>
                        <motion.div 
                          className="step-node" 
                          animate={index === step ? { boxShadow: "0 0 20px rgba(0,255,136,0.6), inset 0 0 10px rgba(0,255,136,0.2)" } : {}}
                          style={{
                            background: index === step ? "linear-gradient(135deg, #00ff88, #6366f1)" : "rgba(0,255,136,0.08)",
                            border: index <= step ? "1.5px solid rgba(0,255,136,0.5)" : "1px solid rgba(0,255,136,0.2)",
                            color: index === step ? "#050818" : "rgba(0,255,136,0.8)",
                            fontWeight: 700,
                          }}
                        >
                          {item.icon}
                        </motion.div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 800, color: index === step ? "#00ff88" : "rgba(255,255,255,0.8)", textShadow: index === step ? "0 0 10px rgba(0,255,136,0.4)" : "none" }}>{item.label}</div>
                          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.55)", lineHeight: 1.5 }}>{item.desc}</div>
                        </div>
                      </motion.div>
                      {index < SCAN_STEPS.length - 1 && <div className="step-line" style={{ background: index < step ? "#00ff88" : "rgba(0,255,136,0.2)", boxShadow: index < step ? "0 0 10px rgba(0,255,136,0.4)" : "none" }} />}
                    </React.Fragment>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* ── ERROR HANDLER ── */}
          {error && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              style={{
                background: "linear-gradient(135deg, rgba(255,23,68,0.1), rgba(255,23,68,0.05))",
                border: "1.5px solid rgba(255,23,68,0.4)",
                borderRadius: 14, padding: "16px 20px", marginBottom: 24,
                color: "#ff5252", fontSize: 14, animation: "fadeUp 0.4s ease",
                textShadow: "0 0 10px rgba(255,23,68,0.3)",
                display: "flex", alignItems: "center", gap: 12,
                boxShadow: "0 0 20px rgba(255,23,68,0.1), inset 0 0 20px rgba(255,23,68,0.03)",
              }}
            >
              <span style={{fontSize: 24}}>⚠️</span>
              <span style={{fontWeight: 600}}>{error}</span>
            </motion.div>
          )}

          {/* ── PREMIUM RESULT CARD ── */}
          {result && (
            <motion.div 
              ref={resultRef} 
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, type: "spring" }}
              style={{ animation: "resultReveal 0.6s cubic-bezier(.34,1.56,.64,1)" }}
            >
              {/* Main verdict */}
              <motion.div 
                className="glow-hover" 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                style={{
                  background: isPhishing 
                    ? "linear-gradient(135deg, rgba(255,23,68,0.08), rgba(239,68,68,0.04))" 
                    : "linear-gradient(135deg, rgba(0,255,136,0.08), rgba(16,185,129,0.04))",
                  border: `1.5px solid ${isPhishing ? "rgba(255,23,68,0.4)" : "rgba(0,255,136,0.4)"}`,
                  borderRadius: 24, padding: "40px 32px", marginBottom: 24,
                  boxShadow: isPhishing 
                    ? "0 0 60px rgba(255,23,68,0.15), inset 0 0 60px rgba(255,23,68,0.04)" 
                    : "0 0 60px rgba(0,255,136,0.15), inset 0 0 60px rgba(0,255,136,0.04)",
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 40, alignItems: "center", justifyContent: "center" }}>
                  <ConfidenceArc value={Math.round(result.confidence * 100)} isPhishing={isPhishing} />
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ fontSize: 10, color: isPhishing ? "#ff5252" : "#00ff88", letterSpacing: "0.15em", marginBottom: 10, fontWeight: 800, textShadow: `0 0 10px ${isPhishing ? "rgba(255,23,68,0.3)" : "rgba(0,255,136,0.3)"}` }}>
                      ⚡ THREAT ASSESSMENT
                    </div>
                    <div className="neon-title" style={{
                      fontSize: "clamp(2rem,5vw,3.2rem)", lineHeight: 1,
                      color: isPhishing ? "#ff5252" : "#00ff88",
                      textShadow: isPhishing ? "0 0 30px rgba(255,23,68,0.6), 0 0 60px rgba(255,23,68,0.3)" : "0 0 30px rgba(0,255,136,0.6), 0 0 60px rgba(0,255,136,0.3)",
                      marginBottom: 12,
                      filter: `drop-shadow(0 0 15px ${isPhishing ? "rgba(255,23,68,0.3)" : "rgba(0,255,136,0.3)"})`,
                    }}>
                      {isPhishing ? "🚨 PHISHING DETECTED" : "✅ LEGITIMATE"}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", wordBreak: "break-all", marginBottom: 16, fontFamily: "'JetBrains Mono',monospace", textShadow: "0 0 8px rgba(0,0,0,0.3)" }}>
                      {result.url}
                    </div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", display: "flex", gap: 16, flexWrap: "wrap" }}>
                      <span>Model: <span style={{ color: "#00ff88", fontWeight: 700, textShadow: "0 0 8px rgba(0,255,136,0.3)" }}>{result.model_used || "AI Classifier"}</span></span>
                      <span>Time: <span style={{ color: "#00ff88", fontWeight: 700, textShadow: "0 0 8px rgba(0,255,136,0.3)" }}>{result.processing_time_ms}ms</span></span>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 180 }}>
                    {[ 
                      { label: "FEATURES", value: result.feature_count, color: "#00ff88" },
                      { label: "RISK FLAGS", value: riskCount, color: riskCount > 5 ? "#ff5252" : "#ffa726" },
                    ].map(s => (
                      <motion.div key={s.label} whileHover={{ scale: 1.05 }} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: "14px 18px", border: `1.5px solid ${s.color}30`, boxShadow: `0 0 15px ${s.color}15` }}>
                        <div style={{ fontSize: 8, color: s.color, letterSpacing: "0.12em", marginBottom: 6, fontWeight: 800, textShadow: `0 0 8px ${s.color}40` }}>{s.label}</div>
                        <div style={{ fontSize: 28, fontWeight: 900, color: s.color, fontFamily: "'JetBrains Mono',monospace", textShadow: `0 0 15px ${s.color}40` }}>
                          {s.value}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Probability bars */}
                <div style={{ marginTop: 32, maxWidth: 520, borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 28 }}>
                  <ProbBar label="Legitimate" value={result.probabilities?.Legitimate || 0} color="#00ff88" delay={0} />
                  <ProbBar label="Phishing" value={result.probabilities?.Phishing || 0} color="#ff5252" delay={150} />
                </div>
              </motion.div>

              {/* Quick signals row */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12, marginBottom: 24 }}
              >
                {[
                  { label: "HTTPS", ok: result.features?.IsHTTPS === 1, yes: "Secure", no: "Insecure" },
                  { label: "IP Domain", ok: result.features?.IsDomainIP === 0, yes: "Normal", no: "IP Detected" },
                  { label: "Obfuscation", ok: result.features?.HasObfuscation === 0, yes: "None", no: "Detected" },
                  { label: "Social Links", ok: result.features?.HasSocialNet === 1, yes: "Present", no: "Absent" },
                  { label: "Copyright", ok: result.features?.HasCopyrightInfo === 1, yes: "Present", no: "Missing" },
                  { label: "Ext. Form", ok: result.features?.HasExternalFormSubmit === 0, yes: "Safe", no: "Unsafe" },
                ].map((sig, idx) => (
                  <motion.div 
                    key={sig.label} 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + idx * 0.05 }}
                    style={{
                      background: sig.ok ? "rgba(0,255,136,0.08)" : "rgba(255,23,68,0.08)",
                      border: `1.5px solid ${sig.ok ? "rgba(0,255,136,0.3)" : "rgba(255,23,68,0.3)"}`,
                      borderRadius: 12, padding: "14px 16px", textAlign: "center",
                      boxShadow: sig.ok ? "0 0 15px rgba(0,255,136,0.1)" : "0 0 15px rgba(255,23,68,0.1)",
                    }}
                  >
                    <div style={{ fontSize: 9, color: sig.ok ? "#00ff88" : "#ff5252", letterSpacing: "0.1em", marginBottom: 6, fontWeight: 800, textShadow: `0 0 8px ${sig.ok ? "rgba(0,255,136,0.3)" : "rgba(255,23,68,0.3)"}` }}>
                      {sig.label}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: sig.ok ? "#00ff88" : "#ff5252", textShadow: `0 0 10px ${sig.ok ? "rgba(0,255,136,0.3)" : "rgba(255,23,68,0.3)"}` }}>
                      {sig.ok ? `✓ ${sig.yes}` : `✗ ${sig.no}`}
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              {/* Warning banner */}
              {isPhishing && (
                <motion.div 
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  style={{
                    background: "linear-gradient(135deg, rgba(255,23,68,0.12), rgba(255,23,68,0.06))",
                    border: "1.5px solid rgba(255,23,68,0.4)",
                    borderRadius: 14, padding: "18px 22px", marginBottom: 24,
                    display: "flex", alignItems: "center", gap: 16,
                    boxShadow: "0 0 30px rgba(255,23,68,0.15), inset 0 0 20px rgba(255,23,68,0.05)",
                  }}
                >
                  <motion.span 
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    style={{ fontSize: 32 }}
                  >
                    🚨
                  </motion.span>
                  <div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#ff5252", marginBottom: 4, textShadow: "0 0 10px rgba(255,23,68,0.3)" }}>
                      Phishing Threat — DO NOT PROCEED
                    </div>
                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
                      This URL exhibits <span style={{color: "#ff5252", fontWeight: 700}}>{riskCount} suspicious signals</span> consistent with phishing attacks. Never enter credentials or personal information on this site.
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Feature grid toggle */}
              <div style={{ marginBottom: 24 }}>
                <motion.button
                  onClick={() => setShowFeatures(!showFeatures)}
                  whileHover={{ boxShadow: "0 0 30px rgba(0,255,136,0.2)" }}
                  style={{
                    width: "100%", padding: "16px 22px",
                    background: "rgba(0,255,136,0.08)", border: "1.5px solid rgba(0,255,136,0.3)",
                    borderRadius: 14, color: "#00ff88", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    fontFamily: "'Syne',sans-serif", fontSize: 14, fontWeight: 800,
                    transition: "all 0.3s",
                    textShadow: "0 0 10px rgba(0,255,136,0.3)",
                    boxShadow: "0 0 20px rgba(0,255,136,0.1)",
                  }}
                >
                  <span>🔬 View All {result.feature_count} ML Features</span>
                  <motion.span 
                    animate={{ rotate: showFeatures ? 180 : 0 }}
                    transition={{ duration: 0.3 }}
                    style={{ fontSize: 16 }}
                  >
                    ▼
                  </motion.span>
                </motion.button>

                {showFeatures && (
                  <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    style={{ marginTop: 16, background: "linear-gradient(135deg, rgba(0,255,136,0.06), rgba(99,102,241,0.03))", border: "1.5px solid rgba(0,255,136,0.2)", borderRadius: 18, padding: 24 }}
                  >
                    {/* Category filters */}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
                      {["All","URL Structure","URL Analysis","Obfuscation","Char Stats","Special Chars","Security","Page Content","Behavior","Keywords","Links"].map(cat => (
                        <motion.button 
                          key={cat} 
                          onClick={() => setActiveCat(cat)}
                          whileHover={{ scale: 1.08 }}
                          style={{
                            padding: "6px 14px", borderRadius: 999, fontSize: 10, cursor: "pointer",
                            border: `1.5px solid ${activeCat === cat ? (CAT_COLOR[cat] || "#00ff88") : "rgba(0,255,136,0.2)"}`,
                            background: activeCat === cat ? `${CAT_COLOR[cat] || "#00ff88"}20` : "transparent",
                            color: activeCat === cat ? (CAT_COLOR[cat] || "#00ff88") : "rgba(255,255,255,0.4)",
                            fontFamily: "'JetBrains Mono',monospace", transition: "all 0.2s",
                            fontWeight: 600,
                            textShadow: activeCat === cat ? `0 0 10px ${CAT_COLOR[cat] || "#00ff88"}40` : "none",
                          }}
                        >
                          {cat}
                        </motion.button>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 10, maxHeight: 600, overflowY: "auto" }}>
                      {filteredFeatures.map(([k, v], i) => (
                        <motion.div
                          key={k}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.02 }}
                        >
                          <FeatureCard name={k} value={v} idx={i} />
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── HOW IT WORKS ── */}
          {!result && !loading && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.7 }}
              style={{ marginTop: 80, animation: "fadeUp 1.2s ease" }}
            >
              <div style={{ textAlign: "center", marginBottom: 36 }}>
                <div style={{ fontSize: 10, color: "#00ff88", letterSpacing: "0.15em", marginBottom: 10, fontWeight: 800, textShadow: "0 0 8px rgba(0,255,136,0.3)" }}>🔍 METHODOLOGY</div>
                <div className="neon-title" style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, textShadow: "0 0 20px rgba(0,255,136,0.3)" }}>How Our AI Analyzes URLs</div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
                {[
                  { icon: "🔗", title: "URL Structure", desc: "Analyzes length, subdomains, special chars, encoding patterns, and path obfuscation techniques." },
                  { icon: "🌐", title: "Domain Analysis", desc: "Validates TLD reputation, checks redirects, detects IP-based domains, and reputation signals." },
                  { icon: "📄", title: "HTML Content", desc: "Scans page metadata, forms, images, scripts, iframes, and detects suspicious embedded content." },
                  { icon: "🤖", title: "DistilBERT AI", desc: "Fine-tuned transformer model classifies URLs on 235K training samples with 52 engineered features." },
                ].map((item, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 + i * 0.1 }}
                    whileHover={{ scale: 1.08, y: -8 }}
                    style={{
                      background: "linear-gradient(135deg, rgba(0,255,136,0.08), rgba(99,102,241,0.04))",
                      border: "1.5px solid rgba(0,255,136,0.25)",
                      borderRadius: 16, padding: "24px 20px",
                      transition: "transform 0.3s, box-shadow 0.3s",
                      boxShadow: "0 0 30px rgba(0,255,136,0.08)",
                      cursor: "pointer",
                    }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 0 50px rgba(0,255,136,0.2), 0 0 80px rgba(99,102,241,0.1)"; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 0 30px rgba(0,255,136,0.08)"; }}
                  >
                    <div style={{ fontSize: 32, marginBottom: 14 }}>{item.icon}</div>
                    <div className="neon-title" style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, marginBottom: 10 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", lineHeight: 1.8 }}>
                      {item.desc}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Stats Section */}
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
                style={{ marginTop: 60, padding: "40px 32px", borderRadius: 20, background: "linear-gradient(135deg, rgba(0,255,136,0.08), rgba(99,102,241,0.04))", border: "1.5px solid rgba(0,255,136,0.25)", textAlign: "center" }}
              >
                <div style={{ fontSize: 10, color: "#00ff88", letterSpacing: "0.15em", marginBottom: 16, fontWeight: 800, textShadow: "0 0 8px rgba(0,255,136,0.3)" }}>📊 PERFORMANCE</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 28 }}>
                  {[
                    { value: "235K", label: "Training URLs", icon: "🎓" },
                    { value: "52", label: "ML Features", icon: "🧬" },
                    { value: "<3s", label: "Analysis Speed", icon: "⚡" },
                    { value: "99%", label: "Accuracy Rate", icon: "🎯" },
                  ].map((stat, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 1.1 + i * 0.1, type: "spring" }}
                    >
                      <div style={{ fontSize: 28, marginBottom: 8 }}>{stat.icon}</div>
                      <div className="neon-title" style={{ fontSize: 32, fontWeight: 900, marginBottom: 4 }}>{stat.value}</div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", letterSpacing: "0.08em" }}>{stat.label}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </main>

        {/* ── PREMIUM FOOTER ── */}
        <footer style={{ 
          borderTop: "1.5px solid rgba(0,255,136,0.15)", 
          padding: "32px 40px", 
          textAlign: "center", 
          background: "linear-gradient(180deg, transparent, rgba(0,255,136,0.03))",
          color: "rgba(255,255,255,0.3)", 
          fontSize: 11, 
          letterSpacing: "0.08em",
          fontFamily: "'JetBrains Mono',monospace",
        }}>
          <div style={{marginBottom: 8}}>
            <span style={{color:"#00ff88",textShadow:"0 0 8px rgba(0,255,136,0.3)",fontWeight:700}}>PhishGuard NEXUS</span> v1.0 · Advanced Phishing Detection System
          </div>
          <div>
            DistilBERT + Logistic Regression · 52 ML Features · 235K Training URLs · Quantum Threat Intelligence
          </div>
        </footer>
      </div>
    </div>
  );
}

