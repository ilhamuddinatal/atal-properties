"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Canvas particle network (hero). Respects reduced motion, pauses offscreen. */
export function Particles({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    let w = 0, h = 0, raf = 0, running = true;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const mouse = { x: -9999, y: -9999 };
    type P = { x: number; y: number; vx: number; vy: number; r: number; gold: boolean };
    let pts: P[] = [];
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(90, Math.max(28, Math.floor((w * h) / 16000)));
      pts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.45, vy: (Math.random() - 0.5) * 0.45,
        r: 1 + Math.random() * 1.8, gold: Math.random() < 0.16,
      }));
    };
    const step = () => {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 130 * 130 && d2 > 1) { const d = Math.sqrt(d2); p.x += (dx / d) * 0.7; p.y += (dy / d) * 0.7; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold ? "rgba(251,191,36,.85)" : "rgba(125,211,252,.8)"; ctx.fill();
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < 115 * 115) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(56,189,248,${0.16 * (1 - d2 / (115 * 115))})`; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      raf = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left; mouse.y = e.clientY - rect.top;
    };
    const io = new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting;
      if (running && !was) raf = requestAnimationFrame(step);
    });
    resize(); step(); io.observe(canvas);
    window.addEventListener("resize", resize);
    canvas.parentElement?.addEventListener("pointermove", onMove);
    return () => {
      running = false; cancelAnimationFrame(raf); io.disconnect();
      window.removeEventListener("resize", resize);
      canvas.parentElement?.removeEventListener("pointermove", onMove);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className={className} />;
}

/** Global JS polish: scroll-reveal, card tilt+spotlight, magnetic buttons, page transition. */
export function Effects() {
  const pathname = usePathname();
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const main = document.querySelector("main");
    if (main && !reduced) { main.classList.remove("page-in"); void (main as HTMLElement).offsetWidth; main.classList.add("page-in"); }

    // Scroll reveal: auto-tag section headings & glass cards not yet revealed
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
    const tag = () => {
      document.querySelectorAll("main section, main article").forEach((el) => {
        if (!el.classList.contains("reveal") && !el.classList.contains("in")) { el.classList.add("reveal"); io.observe(el); }
      });
    };
    tag();
    const mo = new MutationObserver(() => tag());
    if (main) mo.observe(main, { childList: true, subtree: true });

    if (reduced) return () => { io.disconnect(); mo.disconnect(); };

    // Tilt + spotlight via delegation (works for dynamically added cards)
    const onMove = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".tilt, .spotlight");
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      if (el.classList.contains("tilt") && window.matchMedia("(hover:hover)").matches)
        el.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 6}deg) rotateY(${(px - 0.5) * 8}deg) translateY(-4px)`;
    };
    const onOut = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".tilt");
      if (el && !el.contains(e.relatedTarget as Node)) el.style.transform = "";
    };
    // Magnetic buttons
    const onMag = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".magnetic");
      if (!el || !window.matchMedia("(hover:hover)").matches) return;
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
    };
    const onMagOut = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>(".magnetic");
      if (el && !el.contains(e.relatedTarget as Node)) el.style.transform = "";
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointermove", onMag, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.addEventListener("pointerout", onMagOut, { passive: true });
    return () => {
      io.disconnect(); mo.disconnect();
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointermove", onMag);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("pointerout", onMagOut);
    };
  }, [pathname]);
  return null;
}
