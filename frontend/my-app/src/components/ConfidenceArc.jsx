import { useEffect, useState } from "react";

export default function ConfidenceArc({ value, isPhishing }) {
  const [animValue, setAnimValue] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setAnimValue(value), 120);
    return () => clearTimeout(t);
  }, [value]);

  const r = 50;
  const circ = 2 * Math.PI * r;
  const dash = (animValue / 100) * circ;
  const color = isPhishing ? "#ff003c" : "#00ff41";

  return (
    <svg width="130" height="130" viewBox="0 0 130 130">
      {/* Outer tick ring */}
      <circle cx="65" cy="65" r={57} fill="none" stroke={`${color}20`} strokeWidth="1" strokeDasharray="3 9" />
      {/* Background circle */}
      <circle cx="65" cy="65" r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" />
      {/* Progress arc */}
      <circle
        cx="65" cy="65" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ * 0.25}
        strokeLinecap="round"
        style={{
          filter: `drop-shadow(0 0 8px ${color})`,
          transition: "stroke-dasharray 1.4s cubic-bezier(.34,1.56,.64,1)",
        }}
      />
      <text
        x="65" y="60" textAnchor="middle"
        fill="white" fontSize="22" fontWeight="700"
        style={{ fontFamily: "'Space Mono', monospace" }}
      >
        {value}
      </text>
      <text x="65" y="76" textAnchor="middle" fill={`${color}88`} fontSize="8" letterSpacing="1">
        VERDICT CONF.
      </text>
    </svg>
  );
}
