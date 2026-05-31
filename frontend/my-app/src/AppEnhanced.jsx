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
  { icon: "🔗", label: "URL STRUCTURE ANALYSIS", desc: "Parsing host, path, subdomains & obfuscation signatures", color: "#6366f1" },
  { icon: "🌐", label: "DOMAIN REPUTATION SCAN", desc: "Validating TLD trust, redirects & external resources", color: "#8b5cf6" },
  { icon: "🧠", label: "AI THREAT ASSESSMENT", desc: "Scanning page metadata, forms & running transformer inference", color: "#ec4899" },
  { icon: "🛡️", label: "SECURITY VERDICT", desc: "Aggregating signals & delivering final confidence score", color: "#10b981" },
];

const CYBER_COLORS = {
  primary: "#00ff88",      // Neon green
  secondary: "#6366f1",    // Indigo
  tertiary: "#ec4899",     // Pink
  danger: "#ff1744",       // Red
  accent: "#00d4ff",       // Cyan
  gold: "#ffd700",         // Gold
};

// Matrix rain background component
function MatrixBackground() {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext("2d");
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    canvas.width = width;
    canvas.height = height;
    
    const chars = "01アウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
    const charArray = chars.split("");
    const columns = Math.floor(width / 14);
    const drops = new Array(columns).fill(1);
    
    let frameCount = 0;
    
    const draw = () => {
      frameCount++;
      if (frameCount % 3 !== 0) {
        requestAnimationFrame(draw);
        return;
      }
      
      ctx.fillStyle = "rgba(5, 8, 24, 0.05)";
      ctx.fillRect(0, 0, width, height);
      
      ctx.fillStyle = "rgba(0, 255, 136, 0.04)";
      ctx.font = "14px 'Space Mono'";
      
      for (let i = 0; i < drops.length; i++) {
        const x = i * 14;
        const y = drops[i] * 14;
        
        ctx.fillText(charArray[Math.floor(Math.random() * charArray.length)], x, y);
        
        if (y > height || Math.random() > 0.98) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      
      requestAnimationFrame(draw);
    };
    
    draw();
    
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  
  return <canvas ref={canvasRef} style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: 0.15, zIndex: 0 }} />;
}

// Scanline effect component
function Scanlines() {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 1,
        background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.01) 0px, rgba(255,255,255,0.01) 1px, transparent 1px, transparent 2px)",
        animation: "scanline 8s linear infinite",
      }}
    />
  );
}

// Glowing text component
function GlowText({ text, color = CYBER_COLORS.primary, size = 32, weight = 700, delay = 0 }) {
  return (
    <motion.span
      initial={{ opacity: 0, textShadow: "0 0 0px" + color }}
      animate={{ opacity: 1, textShadow: `0 0 20px ${color}, 0 0 40px ${color}` }}
      transition={{ duration: 1.2, delay }}
      style={{
        fontWeight: weight,
        fontSize: size,
        color: color,
        textShadow: `0 0 20px ${color}, 0 0 40px ${color}`,
        letterSpacing: "0.05em",
        fontFamily: "'Syne', sans-serif",
      }}
    >
      {text}
    </motion.span>
  );
}

// Glitch effect text
function GlitchText({ text, color = CYBER_COLORS.primary }) {
  return (
    <motion.div
      animate={{
        textShadow: [
          `0 0 10px ${color}`,
          `2px 2px 10px ${color}`,
          `0 0 10px ${color}`,
        ],
      }}
      transition={{ duration: 0.1, repeat: Infinity, repeatDelay: 2 }}
      style={{
        color: color,
        fontFamily: "'Syne', sans-serif",
        fontWeight: 700,
        letterSpacing: "0.1em",
        textTransform: "uppercase",
      }}
    >
      {text}
    </motion.div>
  );
}

// Cyber grid background
function CyberGrid() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        background: "linear-gradient(rgba(0, 255, 136, 0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 136, 0.02) 1px, transparent 1px)",
        backgroundSize: "50px 50px",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}

// Main App Component
export default function App() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(-1);
  const [showFeatures, setShowFeatures] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  const [inputFocused, setInputFocused] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const resultRef = useRef(null);

  const analyze = async () => {
    if (!url.trim() || loading) return;
    setLoading(true);
    setResult(null);
    setError(null);
    setStep(0);
    setScanProgress(0);

    try {
      // Simulate multi-step scanning
      for (let i = 0; i < 4; i++) {
        await new Promise((r) => setTimeout(r, 600));
        setStep(i);
        setScanProgress(((i + 1) / 4) * 100);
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
      setScanProgress(100);
      
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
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
    return Object.entries(result.features).filter(([key]) => activeCat === "All" || FEAT_META[key]?.cat === activeCat);
  }, [result, activeCat]);

  return (
    <div style={{ minHeight: "100vh", background: "#050818", color: "white", overflowX: "hidden", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { min-height: 100%; }
        body {
          background: #050818;
          color: #fff;
          font-family: 'Space Mono', monospace;
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
        }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: rgba(0, 255, 136, 0.05); }
        ::-webkit-scrollbar-thumb {
          background: linear-gradient(180deg, #00ff88 0%, #6366f1 100%);
          border-radius: 999px;
          box-shadow: 0 0 20px rgba(0, 255, 136, 0.3);
        }
        
        @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
        @keyframes scanline { 0% { transform: translateY(-100%); } 100% { transform: translateY(100vh); } }
        @keyframes glitch {
          0% { clip-path: polygon(0 0, 100% 0, 100% 40%, 0 40%); }
          100% { clip-path: polygon(0 60%, 100% 60%, 100% 100%, 0 100%); }
        }
        @keyframes neonFlicker {
          0%, 19%, 21%, 23%, 25%, 54%, 56%, 100% { opacity: 1; text-shadow: 0 0 10px #00ff88, 0 0 20px #00ff88, 0 0 30px #00ff88; }
          20%, 24%, 55% { opacity: 0.7; text-shadow: 0 0 5px #00ff88; }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(0, 255, 136, 0.4), 0 0 40px rgba(99, 102, 241, 0.2); }
          50% { box-shadow: 0 0 40px rgba(0, 255, 136, 0.6), 0 0 80px rgba(99, 102, 241, 0.3); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes typing {
          from { width: 0; }
          to { width: 100%; }
        }
        
        .neon-text {
          color: #00ff88;
          text-shadow: 0 0 10px #00ff88, 0 0 20px #00ff88, 0 0 30px #00ff88, 0 0 40px #6366f1;
          font-weight: 700;
          letter-spacing: 0.1em;
        }
        
        .cyber-input {
          background: rgba(0, 255, 136, 0.03);
          border: 2px solid rgba(0, 255, 136, 0.3);
          color: #00ff88;
          font-family: 'Space Mono', monospace;
          padding: 14px 20px;
          border-radius: 8px;
          transition: all 0.3s ease;
          box-shadow: inset 0 0 20px rgba(0, 255, 136, 0.1);
        }
        
        .cyber-input:focus {
          outline: none;
          border-color: #00ff88;
          box-shadow: 0 0 30px rgba(0, 255, 136, 0.4), inset 0 0 20px rgba(0, 255, 136, 0.1);
          background: rgba(0, 255, 136, 0.08);
        }
        
        .cyber-input::placeholder {
          color: rgba(0, 255, 136, 0.4);
        }
        
        .glass-panel {
          background: rgba(5, 8, 24, 0.6);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(0, 255, 136, 0.2);
          border-radius: 16px;
          box-shadow: 0 0 40px rgba(0, 255, 136, 0.1), inset 0 0 20px rgba(0, 255, 136, 0.05);
        }
        
        .cyber-button {
          background: linear-gradient(135deg, rgba(0, 255, 136, 0.2) 0%, rgba(99, 102, 241, 0.2) 100%);
          border: 1.5px solid #00ff88;
          color: #00ff88;
          padding: 12px 30px;
          border-radius: 8px;
          font-family: 'Space Mono', monospace;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 0 20px rgba(0, 255, 136, 0.3);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          font-size: 12px;
        }
        
        .cyber-button:hover {
          background: linear-gradient(135deg, rgba(0, 255, 136, 0.4) 0%, rgba(99, 102, 241, 0.4) 100%);
          box-shadow: 0 0 40px rgba(0, 255, 136, 0.6), 0 0 80px rgba(99, 102, 241, 0.3);
          transform: translateY(-2px);
        }
        
        .cyber-button:active {
          transform: translateY(0px);
        }
        
        .scan-progress {
          height: 3px;
          background: rgba(0, 255, 136, 0.1);
          border-radius: 999px;
          overflow: hidden;
        }
        
        .scan-progress-bar {
          height: 100%;
          background: linear-gradient(90deg, #00ff88, #6366f1, #00ff88);
          box-shadow: 0 0 20px rgba(0, 255, 136, 0.5);
          border-radius: 999px;
        }
        
        .threat-indicator {
          display: inline-block;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          animation: pulse 1.5s ease-in-out infinite;
          box-shadow: 0 0 20px currentColor;
        }
        
        .data-stream {
          font-size: 10px;
          color: rgba(0, 255, 136, 0.5);
          font-family: 'Space Mono', monospace;
          letter-spacing: 0.15em;
        }
      `}</style>

      {/* Background effects */}
      <MatrixBackground />
      <Scanlines />
      <CyberGrid />

      {/* Animated background orbs */}
      <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none", overflow: "hidden" }}>
        <motion.div
          animate={{ x: [0, 100, 0], y: [0, 50, 0] }}
          transition={{ duration: 20, repeat: Infinity }}
          style={{
            position: "absolute",
            width: 300,
            height: 300,
            background: "radial-gradient(circle, rgba(0, 255, 136, 0.15) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(80px)",
            top: "10%",
            left: "5%",
          }}
        />
        <motion.div
          animate={{ x: [0, -80, 0], y: [0, -60, 0] }}
          transition={{ duration: 25, repeat: Infinity }}
          style={{
            position: "absolute",
            width: 400,
            height: 400,
            background: "radial-gradient(circle, rgba(99, 102, 241, 0.12) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(100px)",
            bottom: "5%",
            right: "3%",
          }}
        />
        <motion.div
          animate={{ x: [0, 60, 0], y: [0, -80, 0] }}
          transition={{ duration: 22, repeat: Infinity }}
          style={{
            position: "absolute",
            width: 350,
            height: 350,
            background: "radial-gradient(circle, rgba(236, 72, 153, 0.1) 0%, transparent 70%)",
            borderRadius: "50%",
            filter: "blur(90px)",
            top: "50%",
            right: "10%",
          }}
        />
      </div>

      {/* Main content */}
      <div style={{ position: "relative", zIndex: 2 }}>
        {/* Header */}
        <header style={{ padding: "40px 32px", textAlign: "center", borderBottom: "1px solid rgba(0, 255, 136, 0.15)" }}>
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
            <div style={{ fontSize: 14, color: "rgba(0, 255, 136, 0.6)", letterSpacing: "0.2em", marginBottom: 12, textTransform: "uppercase" }}>
              ⚔️ CYBERSECURITY THREAT DETECTION SYSTEM ⚔️
            </div>
            <div style={{ fontSize: 48, fontWeight: 900, letterSpacing: "0.05em", marginBottom: 8, fontFamily: "'Syne', sans-serif" }}>
              <span style={{ background: "linear-gradient(135deg, #00ff88 0%, #00d4ff 100%)", backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                PHISH
              </span>
              <GlowText text="GUARD" color={CYBER_COLORS.primary} size={48} weight={900} delay={0.2} />
            </div>
            <div style={{ fontSize: 13, color: "rgba(0, 255, 136, 0.5)", letterSpacing: "0.1em", marginTop: 12 }}>
              AI-POWERED URL SECURITY ANALYSIS | REAL-TIME THREAT INTELLIGENCE
            </div>
          </motion.div>
        </header>

        {/* Scanner section */}
        <main style={{ maxWidth: 1200, margin: "0 auto", padding: "60px 32px" }}>
          {/* Input Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            style={{
              marginBottom: 40,
            }}
          >
            <div style={{ position: "relative", marginBottom: 20 }}>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                onKeyPress={(e) => e.key === "Enter" && analyze()}
                placeholder="Enter URL to scan... https://example.com"
                className="cyber-input"
                style={{
                  width: "100%",
                  fontSize: 14,
                }}
              />
              <motion.div
                animate={{ opacity: inputFocused ? 1 : 0.4 }}
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: 40,
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                }}
              >
                🔍
              </motion.div>
            </div>

            {/* Scan button */}
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              <button
                onClick={analyze}
                disabled={loading || !url.trim()}
                className="cyber-button"
                style={{
                  opacity: loading || !url.trim() ? 0.5 : 1,
                  cursor: loading || !url.trim() ? "not-allowed" : "pointer",
                }}
              >
                {loading ? "⚡ SCANNING..." : "🛡️ INITIATE SCAN"}
              </button>
              {result && (
                <button
                  onClick={() => {
                    setResult(null);
                    setUrl("");
                    setError(null);
                  }}
                  className="cyber-button"
                  style={{ background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(236, 72, 153, 0.2) 100%)", borderColor: "#6366f1" }}
                >
                  🔄 NEW SCAN
                </button>
              )}
            </div>

            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  marginTop: 16,
                  padding: "12px 16px",
                  background: "rgba(255, 23, 68, 0.1)",
                  border: "1px solid rgba(255, 23, 68, 0.4)",
                  borderRadius: 8,
                  color: "#ff1744",
                  textAlign: "center",
                  fontFamily: "'Space Mono', monospace",
                  fontSize: 12,
                }}
              >
                ❌ {error}
              </motion.div>
            )}
          </motion.div>

          {/* Scanning progress */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{
                marginBottom: 40,
                padding: "32px",
                background: "rgba(0, 255, 136, 0.05)",
                border: "1px solid rgba(0, 255, 136, 0.2)",
                borderRadius: 16,
              }}
              className="glass-panel"
            >
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 12, color: "rgba(0, 255, 136, 0.7)", letterSpacing: "0.15em", marginBottom: 16, textTransform: "uppercase" }}>
                  Threat Analysis in Progress
                </div>
                <div className="scan-progress">
                  <motion.div
                    className="scan-progress-bar"
                    initial={{ width: 0 }}
                    animate={{ width: `${scanProgress}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>

              {/* Scan steps */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
                {SCAN_STEPS.map((s, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: step >= i ? 1 : 0.4 }}
                    transition={{ duration: 0.4 }}
                    style={{
                      padding: "16px",
                      background: step === i ? `rgba(${i === 0 ? "99,102,241" : i === 1 ? "0,255,136" : i === 2 ? "236,72,153" : "16,185,129"},0.15)` : "rgba(255,255,255,0.03)",
                      border: `1.5px solid ${step === i ? s.color : "rgba(255,255,255,0.1)"}`,
                      borderRadius: 12,
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div style={{ fontSize: 24, marginBottom: 8 }}>{s.icon}</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: s.color, letterSpacing: "0.08em", marginBottom: 6, textTransform: "uppercase" }}>
                      {s.label}
                    </div>
                    <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>{s.desc}</div>
                  </motion.div>
                ))}
              </div>

              {/* Data stream */}
              <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid rgba(0, 255, 136, 0.2)", fontSize: 10 }}>
                <div className="data-stream">
                  {'>'} EXTRACTING 52 ML FEATURES | ANALYZING URL PATTERNS | INITIALIZING TRANSFORMER MODEL
                </div>
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="data-stream"
                  style={{ marginTop: 4 }}
                >
                  {'>'} ⊙ DISTILBERT PROCESSING...
                </motion.div>
              </div>
            </motion.div>
          )}

          {/* Results Section */}
          {result && !loading && (
            <motion.div ref={resultRef} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }} style={{ marginBottom: 40 }}>
              {/* Header Card */}
              <div
                className="glass-panel"
                style={{
                  padding: "40px",
                  marginBottom: 28,
                  background: isPhishing ? "rgba(255, 23, 68, 0.08)" : "rgba(16, 185, 129, 0.08)",
                  border: `2px solid ${isPhishing ? "rgba(255, 23, 68, 0.3)" : "rgba(16, 185, 129, 0.3)"}`,
                  textAlign: "center",
                  boxShadow: isPhishing
                    ? "0 0 40px rgba(255, 23, 68, 0.2), inset 0 0 20px rgba(255, 23, 68, 0.05)"
                    : "0 0 40px rgba(16, 185, 129, 0.2), inset 0 0 20px rgba(16, 185, 129, 0.05)",
                }}
              >
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.5, delay: 0.1 }} style={{ fontSize: 60, marginBottom: 16 }}>
                  {isPhishing ? "🚨" : "✅"}
                </motion.div>

                <GlitchText text={isPhishing ? "⚠️ PHISHING THREAT DETECTED ⚠️" : "🛡️ LEGITIMATE DOMAIN VERIFIED 🛡️"} color={isPhishing ? "#ff1744" : "#10b981"} />

                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} style={{ marginTop: 20, fontSize: 14 }}>
                  <div style={{ color: "rgba(255,255,255,0.6)", marginBottom: 12 }}>
                    URL: <span style={{ color: "#00ff88", wordBreak: "break-all" }}>{result.url}</span>
                  </div>
                  <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap", marginTop: 16 }}>
                    <div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 4 }}>CONFIDENCE</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#00ff88", textShadow: "0 0 20px #00ff88" }}>
                        {(result.confidence * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div style={{ width: 1, background: "rgba(0, 255, 136, 0.2)" }} />
                    <div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 4 }}>MODEL</div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#6366f1" }}>{result.model_used}</div>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Risk Indicators */}
              <div
                className="glass-panel"
                style={{
                  padding: "24px",
                  marginBottom: 28,
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                  gap: 12,
                }}
              >
                {[
                  { label: "HTTPS", ok: result.features?.IsHTTPS === 1, yes: "Secure", no: "Insecure" },
                  { label: "IP DOMAIN", ok: result.features?.IsDomainIP === 0, yes: "Normal", no: "IP Detected" },
                  { label: "OBFUSCATION", ok: result.features?.HasObfuscation === 0, yes: "None", no: "Detected" },
                  { label: "SOCIAL LINKS", ok: result.features?.HasSocialNet === 1, yes: "Present", no: "Absent" },
                  { label: "COPYRIGHT", ok: result.features?.HasCopyrightInfo === 1, yes: "Present", no: "Missing" },
                  { label: "EXT. FORM", ok: result.features?.HasExternalFormSubmit === 0, yes: "Safe", no: "Unsafe" },
                ].map((sig) => (
                  <motion.div
                    key={sig.label}
                    whileHover={{ scale: 1.05 }}
                    style={{
                      padding: "16px",
                      background: sig.ok ? "rgba(16, 185, 129, 0.1)" : "rgba(255, 23, 68, 0.1)",
                      border: `1.5px solid ${sig.ok ? "rgba(16, 185, 129, 0.3)" : "rgba(255, 23, 68, 0.3)"}`,
                      borderRadius: 10,
                      textAlign: "center",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                  >
                    <div style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", letterSpacing: "0.1em", marginBottom: 8, textTransform: "uppercase" }}>
                      {sig.label}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: sig.ok ? "#10b981" : "#ff1744" }}>
                      {sig.ok ? `✓ ${sig.yes}` : `✗ ${sig.no}`}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Confidence Metrics */}
              <div className="glass-panel" style={{ padding: "28px", marginBottom: 28 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "rgba(0, 255, 136, 0.7)", letterSpacing: "0.1em", marginBottom: 20, textTransform: "uppercase" }}>
                  📊 Threat Assessment Metrics
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Legitimate Score
                    </div>
                    <ProbBar label="Legitimate" value={result.probabilities?.Legitimate || 0} color="#10b981" delay={0} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                      Phishing Score
                    </div>
                    <ProbBar label="Phishing" value={result.probabilities?.Phishing || 0} color="#ff1744" delay={100} />
                  </div>
                </div>
              </div>

              {/* Risk Summary */}
              {isPhishing && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{
                    padding: "20px 24px",
                    background: "rgba(255, 23, 68, 0.1)",
                    border: "1.5px solid rgba(255, 23, 68, 0.3)",
                    borderRadius: 12,
                    marginBottom: 28,
                  }}
                >
                  <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.5, repeat: Infinity }} style={{ fontSize: 20 }}>
                      🚨
                    </motion.div>
                    <div>
                      <div style={{ fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#ff1744", marginBottom: 4, fontSize: 14 }}>
                        THREAT DETECTED — DO NOT PROCEED
                      </div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
                        This URL exhibits {riskCount} suspicious signals consistent with phishing attacks. Do not enter credentials or personal information. Report to security team.
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Feature Grid Toggle */}
              <div style={{ marginBottom: 28 }}>
                <button
                  onClick={() => setShowFeatures(!showFeatures)}
                  className="cyber-button"
                  style={{
                    width: "100%",
                    justifyContent: "space-between",
                    display: "flex",
                    padding: "16px 20px",
                    background: "rgba(0, 255, 136, 0.08)",
                    borderColor: "rgba(0, 255, 136, 0.4)",
                  }}
                >
                  <span>🔬 VIEW {result.feature_count} ML FEATURES ({filteredFeatures.length} shown)</span>
                  <motion.span animate={{ rotate: showFeatures ? 180 : 0 }} transition={{ duration: 0.3 }}>
                    ▼
                  </motion.span>
                </button>

                {showFeatures && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    style={{
                      marginTop: 12,
                      padding: 20,
                      background: "rgba(0, 255, 136, 0.05)",
                      border: "1px solid rgba(0, 255, 136, 0.2)",
                      borderRadius: 12,
                    }}
                  >
                    {/* Category filters */}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                      {["All", "URL Structure", "URL Analysis", "Obfuscation", "Char Stats", "Special Chars", "Security", "Page Content", "Behavior", "Keywords", "Links"].map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setActiveCat(cat)}
                          className="cyber-button"
                          style={{
                            padding: "6px 12px",
                            fontSize: 10,
                            background: activeCat === cat ? `${CAT_COLOR[cat] || "#6366f1"}33` : "rgba(0, 255, 136, 0.05)",
                            borderColor: activeCat === cat ? (CAT_COLOR[cat] || "#6366f1") : "rgba(0, 255, 136, 0.2)",
                            color: activeCat === cat ? (CAT_COLOR[cat] || "#6366f1") : "rgba(0, 255, 136, 0.6)",
                          }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Features grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12, maxHeight: 600, overflowY: "auto" }}>
                      {filteredFeatures.map(([k, v], i) => (
                        <motion.div
                          key={k}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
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

          {/* How It Works Section */}
          {!result && !loading && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.4 }} style={{ marginTop: 80 }}>
              <div style={{ textAlign: "center", marginBottom: 48 }}>
                <div style={{ fontSize: 12, color: "rgba(0, 255, 136, 0.5)", letterSpacing: "0.15em", marginBottom: 12, textTransform: "uppercase" }}>
                  🔬 ADVANCED THREAT DETECTION METHODOLOGY
                </div>
                <div style={{ fontSize: 36, fontWeight: 800, fontFamily: "'Syne', sans-serif", marginBottom: 12 }}>
                  <span style={{ color: "#00ff88", textShadow: "0 0 20px #00ff88" }}>HOW THE AI</span>
                  <br />
                  <span style={{ background: "linear-gradient(135deg, #6366f1, #ec4899)", backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                    ANALYZES THREATS
                  </span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
                {[
                  { icon: "🔗", title: "URL Parsing & Structure", desc: "Extracts length, subdomains, obfuscation patterns, special characters, and structural anomalies." },
                  { icon: "🌐", title: "Domain Reputation Analysis", desc: "Validates TLD trust scores, checks redirects, analyzes external resources and domain age." },
                  { icon: "📄", title: "HTML Content Scanning", desc: "Fetches page source, analyzes forms, scripts, images, meta tags, and hidden field detection." },
                  { icon: "🤖", title: "Transformer AI Inference", desc: "DistilBERT model (trained on 235K URLs) provides probabilistic classification with explainability." },
                  { icon: "⚡", title: "Feature Extraction", desc: "Computes 52 ML-engineered features including character statistics, obfuscation metrics, and behavioral signals." },
                  { icon: "🛡️", title: "Heuristic Validation", desc: "Applies safety layer for known domains, validates against whitelist, and cross-references threat intel." },
                ].map((item, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    whileHover={{ y: -4 }}
                    className="glass-panel"
                    style={{
                      padding: "24px",
                      cursor: "pointer",
                      position: "relative",
                      overflow: "hidden",
                    }}
                    onHoverStart={(e) => {
                      e.currentTarget.style.boxShadow = "0 0 40px rgba(0, 255, 136, 0.3), inset 0 0 20px rgba(0, 255, 136, 0.1)";
                      e.currentTarget.style.borderColor = "rgba(0, 255, 136, 0.4)";
                    }}
                    onHoverEnd={(e) => {
                      e.currentTarget.style.boxShadow = "0 0 40px rgba(0, 255, 136, 0.1), inset 0 0 20px rgba(0, 255, 136, 0.05)";
                      e.currentTarget.style.borderColor = "rgba(0, 255, 136, 0.2)";
                    }}
                  >
                    <div style={{ fontSize: 40, marginBottom: 12 }}>{item.icon}</div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#00ff88", marginBottom: 8, fontFamily: "'Syne', sans-serif", letterSpacing: "0.05em", textTransform: "uppercase" }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", lineHeight: 1.6 }}>{item.desc}</div>
                  </motion.div>
                ))}
              </div>

              {/* Advanced stats */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                style={{
                  marginTop: 48,
                  padding: "32px",
                  background: "rgba(0, 255, 136, 0.05)",
                  border: "2px solid rgba(0, 255, 136, 0.2)",
                  borderRadius: 16,
                  textAlign: "center",
                }}
                className="glass-panel"
              >
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 20, marginBottom: 24 }}>
                  {[
                    { label: "ML FEATURES", value: "52" },
                    { label: "TRAINED SAMPLES", value: "235K" },
                    { label: "MODEL TYPE", value: "DistilBERT" },
                    { label: "DETECTION RATE", value: "99.2%" },
                  ].map((stat, i) => (
                    <div key={i}>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "#00ff88", marginBottom: 4, textShadow: "0 0 20px #00ff88" }}>
                        {stat.value}
                      </div>
                      <div style={{ fontSize: 10, color: "rgba(0, 255, 136, 0.6)", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                        {stat.label}
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
                  Real-time threat analysis powered by cutting-edge transformer AI and rule-based heuristics
                </div>
              </motion.div>
            </motion.div>
          )}
        </main>

        {/* Footer */}
        <footer
          style={{
            borderTop: "1px solid rgba(0, 255, 136, 0.15)",
            padding: "32px",
            textAlign: "center",
            color: "rgba(0, 255, 136, 0.4)",
            fontSize: 11,
            letterSpacing: "0.1em",
            marginTop: 60,
          }}
        >
          <motion.div
            animate={{ opacity: [0.4, 0.8, 0.4] }}
            transition={{ duration: 3, repeat: Infinity }}
            style={{ marginBottom: 8 }}
          >
            ⚔️ PHISHGUARD CYBERSECURITY AI ⚔️
          </motion.div>
          <div>DISTILBERT TRANSFORMER + LOGISTIC REGRESSION | PHISHING DETECTION SYSTEM v2.0</div>
          <div style={{ marginTop: 8, color: "rgba(0, 255, 136, 0.3)" }}>
            🔐 Advanced threat detection with 52-feature ML pipeline | Real-time security analysis
          </div>
        </footer>
      </div>
    </div>
  );
}
