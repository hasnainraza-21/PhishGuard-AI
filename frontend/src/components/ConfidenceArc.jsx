export default function ConfidenceArc({ value, isPhishing }) {
  const r = 52, circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  const color = isPhishing ? "#ef4444" : "#10b981";
  return (
    <svg width="130" height="130" viewBox="0 0 130 130">
      <circle cx="65" cy="65" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
      <circle cx="65" cy="65" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ * 0.25}
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: "stroke-dasharray 1.4s cubic-bezier(.34,1.56,.64,1)" }}
      />
      <text x="65" y="60" textAnchor="middle" fill="white" fontSize="22" fontWeight="700"
        style={{ fontFamily: "'Space Mono', monospace" }}>{value}</text>
      <text x="65" y="78" textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize="11">
        CONFIDENCE %
      </text>
    </svg>
  );
}
