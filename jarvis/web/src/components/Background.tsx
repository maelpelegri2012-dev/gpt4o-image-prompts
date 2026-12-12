import { useEffect, useRef } from "react";

/** Grille technique + particules flottantes (canvas, léger). */
export function Background({ particles }: { particles: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c || !particles || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d")!;
    let w = 0, h = 0, raf = 0;
    const dpr = Math.min(devicePixelRatio, 2);
    const resize = () => { w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr; };
    resize();
    addEventListener("resize", resize);
    const n = Math.min(90, Math.floor(innerWidth / 16));
    const pts = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: (Math.random() * 1.4 + 0.3) * dpr,
      vx: (Math.random() - 0.5) * 0.15 * dpr, vy: (-Math.random() * 0.25 - 0.05) * dpr, a: Math.random() * 0.6 + 0.2,
    }));
    const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#00D9FF";
    let color = accent();
    const colorTimer = setInterval(() => (color = accent()), 1000);
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
        if (p.x < -5) p.x = w + 5; else if (p.x > w + 5) p.x = -5;
        ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin((Date.now() / 900) + p.x));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); clearInterval(colorTimer); removeEventListener("resize", resize); };
  }, [particles]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(var(--accent) 1px, transparent 1px), linear-gradient(90deg, var(--accent) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="scanline" />
    </div>
  );
}
