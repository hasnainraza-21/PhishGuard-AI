export default function HexGrid() {
  return (
    <svg
      style={{
        position: "fixed", inset: 0, width: "100%", height: "100%",
        zIndex: 0, opacity: 0.035, pointerEvents: "none",
      }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id="hex" width="56" height="100" patternUnits="userSpaceOnUse" patternTransform="scale(1.2)">
          <polygon points="28,2 54,16 54,44 28,58 2,44 2,16" fill="none" stroke="#00ff41" strokeWidth="1" />
          <polygon points="28,52 54,66 54,94 28,108 2,94 2,66" fill="none" stroke="#00ff41" strokeWidth="1" />
          <polygon points="56,27 82,41 82,69 56,83 30,69 30,41" fill="none" stroke="#00ff41" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hex)" />
    </svg>
  );
}
