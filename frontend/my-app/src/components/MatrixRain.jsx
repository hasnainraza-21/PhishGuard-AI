import { useEffect, useRef } from "react";

const CHARS = "01アイウエオカキクケコ@#$%&!<>[]{}|/\\ABCDEFabcdef0123456789";

export default function MatrixRain() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    const FS = 13;
    let W, H, cols, drops;

    const init = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      cols = Math.floor(W / FS);
      drops = Array.from({ length: cols }, () => Math.random() * -60);
    };

    init();

    const draw = () => {
      ctx.fillStyle = "rgba(0,12,10,0.05)";
      ctx.fillRect(0, 0, W, H);
      ctx.font = `${FS}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)];
        const y = drops[i] * FS;
        // Bright white head, green trail
        if (drops[i] >= 0 && drops[i] < 2) {
          ctx.fillStyle = "rgba(200,255,220,0.9)";
        } else {
          ctx.fillStyle = `rgba(0,255,65,${(Math.random() * 0.25 + 0.35).toFixed(2)})`;
        }
        ctx.fillText(char, i * FS, y);
        if (y > H && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.45;
      }

      animId = requestAnimationFrame(draw);
    };

    draw();

    const onResize = () => init();
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", opacity: 0.13 }}
    />
  );
}
