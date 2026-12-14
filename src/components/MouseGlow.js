"use client";
import { useEffect, useRef } from "react";

/* Cursor-follow light: a soft radial glow trails the pointer with eased
   motion, and cards/panels get a spotlight highlight at the cursor point.
   Pointer-events are disabled so it never blocks interaction, and it is
   skipped entirely on touch devices / reduced-motion preferences. */
export default function MouseGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glow = glowRef.current;
    let tx = window.innerWidth / 2, ty = window.innerHeight / 3;
    let x = tx, y = ty, raf;

    const onMove = (e) => {
      tx = e.clientX; ty = e.clientY;
      const card = e.target.closest?.(".card, .panel, .stat, .cta");
      if (card) {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
    };
    const loop = () => {
      x += (tx - x) * 0.085;
      y += (ty - y) * 0.085;
      if (glow) glow.style.transform = `translate(${x - 340}px, ${y - 340}px)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => { window.removeEventListener("mousemove", onMove); cancelAnimationFrame(raf); };
  }, []);

  return <div ref={glowRef} className="mouse-glow" aria-hidden="true" />;
}
