export default function GlowOrbs() {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", overflow: "hidden" }}>
      <div style={{
        position: "absolute", width: 600, height: 600, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(0,255,65,0.10) 0%, transparent 70%)",
        top: -200, left: -150, filter: "blur(60px)",
        animation: "orbFloat1 14s ease-in-out infinite",
      }} />
      <div style={{
        position: "absolute", width: 420, height: 420, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(0,229,255,0.07) 0%, transparent 70%)",
        bottom: -80, right: -60, filter: "blur(50px)",
        animation: "orbFloat2 18s ease-in-out infinite",
      }} />
      <div style={{
        position: "absolute", width: 300, height: 300, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(0,179,65,0.05) 0%, transparent 70%)",
        top: "35%", left: "35%", filter: "blur(70px)",
        animation: "orbFloat3 22s ease-in-out infinite",
      }} />
    </div>
  );
}
