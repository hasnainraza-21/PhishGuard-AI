import { FEAT_META, CAT_COLOR } from "../featureMeta";

export default function FeatureCard({ name, value, idx }) {
  const meta = FEAT_META[name] || { cat: "Other", desc: name, risk: () => false };
  const risky = meta.risk(value);
  const color = risky ? "#ef4444" : (CAT_COLOR[meta.cat] || "#64748b");
  const fmtV = v => {
    if (typeof v === "number") return Number.isInteger(v) ? String(v) : v.toFixed(4);
    return String(v);
  };

  return (
    <div style={{
      background: risky ? "rgba(239,68,68,0.05)" : "rgba(255,255,255,0.03)",
      border: `1px solid ${risky ? "rgba(239,68,68,0.25)" : "rgba(255,255,255,0.08)"}`,
      borderRadius: 10, padding: "10px 12px",
      position: "relative", overflow: "hidden",
      animation: `fadeUp 0.4s ease ${Math.min(idx * 0.02, 0.5)}s both`,
      transition: "transform 0.2s, box-shadow 0.2s",
    }}>
      <div style={{
        position: "absolute", top: 0, left: 0,
        width: 3, height: "100%", background: color,
        borderRadius: "3px 0 0 3px",
      }} />
      <div style={{ paddingLeft: 8, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            fontSize: 10, color, fontWeight: 700,
            letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 2,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          }}>
            {name}
          </div>
          <div style={{ fontSize: 10, color: "rgba(255,255,255,0.35)", marginBottom: 5, lineHeight: 1.4 }}>
            {meta.desc}
          </div>
          <span style={{
            fontSize: 9, padding: "2px 6px", borderRadius: 4,
            background: `${color}18`, color, fontWeight: 600,
          }}>
            {meta.cat}
          </span>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{
            fontSize: 15, fontWeight: 800,
            color: risky ? "#ef4444" : "white",
            fontFamily: "'Space Mono', monospace",
          }}>
            {fmtV(value)}
          </div>
          {risky && (
            <div style={{ fontSize: 9, color: "#ef4444", marginTop: 2 }}>⚠ RISK</div>
          )}
        </div>
      </div>
    </div>
  );
}
