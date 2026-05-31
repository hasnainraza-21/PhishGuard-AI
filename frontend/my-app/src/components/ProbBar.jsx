import { useState, useEffect } from "react";

export default function ProbBar({ label, value, color, delay = 0 }) {
  const [w, setW] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setW(value * 100), 300 + delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{
          color: "rgba(255,255,255,0.7)", letterSpacing: "0.06em",
          textTransform: "uppercase", fontSize: 11,
        }}>
          {label}
        </span>
        <span style={{ color, fontWeight: 700, fontFamily: "'Space Mono', monospace", fontSize: 11 }}>
          {(value * 100).toFixed(1)}%
        </span>
      </div>
      <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 99, overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${w}%`, borderRadius: 99,
          background: `linear-gradient(90deg, ${color}66, ${color})`,
          boxShadow: `0 0 14px ${color}88`,
          transition: "width 1.2s cubic-bezier(.34,1.56,.64,1)",
        }} />
      </div>
    </div>
  );
}
