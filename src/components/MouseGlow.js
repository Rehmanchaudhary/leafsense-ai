"use client";
import { useEffect, useRef } from "react";

/* Cursor-follow light: a soft radial glow trails the pointer with eased
   (lerped) motion, and cards/panels/ui-cards get a spotlight highlight
   at the cursor point via --mx/--my. Pointer-events are disabled so it
   never blocks interaction. Skipped entirely on coarse pointers
   (touch) and reduced-motion preferences; the rAF loop also pauses
   while the tab is hidden or the pointer leaves the window, and the
   glow fades in only after the first real pointer move so it never
   sits parked mid-screen on load. */
const SPOTLIGHT_SELECTOR =
  ".card, .panel, .stat, .cta, .ui-card, .hero-metric, .glass, .panel-glass";

export default function MouseGlow() {
  const glowRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glow = glowRef.current;
    if (!glow) return;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 3;
    let x = tx;
    let y = ty;
    let raf = 0;
    let running = false;
    let seen = false;
    let spotRaf = 0;

    glow.style.opacity = "0";
    glow.style.transition = "opacity .6s ease";

    const loop = () => {
      x += (tx - x) * 0.085;
      y += (ty - y) * 0.085;
      glow.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      // Keep looping only while still easing toward the target.
      if (Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) {
        raf = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };
    const kick = () => {
      if (!running && !document.hidden) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        x = tx;
        y = ty;
        glow.style.opacity = "1";
      }
      if (!spotRaf) {
        const target = e.target, cx = e.clientX, cy = e.clientY;
        spotRaf = requestAnimationFrame(() => {
          spotRaf = 0;
          const card = target.closest?.(SPOTLIGHT_SELECTOR);
          if (card) {
            const r = card.getBoundingClientRect();
            card.style.setProperty("--mx", `${cx - r.left}px`);
            card.style.setProperty("--my", `${cy - r.top}px`);
          }
        });
      }
      kick();
    };
    const onLeave = () => {
      glow.style.opacity = "0";
    };
    const onEnter = () => {
      if (seen) glow.style.opacity = "1";
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        running = false;
      } else {
        kick();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={glowRef} className="mouse-glow" aria-hidden="true" />;
}
