"use client";
import { useEffect, useRef } from "react";

/* Premium custom cursor: a precise dot that tracks the pointer
 * closely plus an eased trailing ring with a soft glow, working
 * alongside the MouseGlow spotlight. The ring expands (with an
 * optional label from data-cursor-label) over interactive elements,
 * shrinks on press, and a click spawns a ripple.
 *
 * Usability guardrails:
 * - Only on fine pointers (mouse/trackpad); never on touch.
 * - Disabled entirely with prefers-reduced-motion.
 * - Native cursor is hidden ONLY while this component is active
 *   (body.premium-cursor, added by JS itself) and text inputs /
 *   textareas / selects always keep their normal native cursor,
 *   with the custom cursor fading out over them.
 * - pointer-events: none everywhere; transform-only animation in a
 *   single rAF loop that stops when settled, hidden, or off-window. */
const INTERACTIVE =
  'a, button, [role="button"], .card, .stat, .ui-card, label, summary';
const TEXT_FIELD = 'input, textarea, select, [contenteditable="true"]';

export default function PremiumCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !label) return;

    document.body.classList.add("premium-cursor");

    let tx = -100, ty = -100;       // pointer target
    let dx = -100, dy = -100;       // dot position (fast lerp)
    let rx = -100, ry = -100;       // ring position (slow lerp)
    let scale = 1, targetScale = 1; // ring scale
    let raf = 0, running = false, seen = false;
    let snapX = null, snapY = null; // magnetic snap toward labelled CTAs
    let lastTrail = 0, trailFlip = false;
    /* Leaf-sparkle trail: pooled spans, WAAPI fade, transform/opacity only. */
    const trailPool = Array.from({ length: 16 }, () => {
      const el = document.createElement("span");
      el.className = "cursor-trail";
      el.style.opacity = "0";
      document.body.appendChild(el);
      return el;
    });
    let trailIdx = 0;
    const spawnTrail = (x, y) => {
      const el = trailPool[trailIdx++ % trailPool.length];
      trailFlip = !trailFlip;
      el.className = "cursor-trail" + (trailFlip ? " cyan" : "");
      el.getAnimations().forEach((a) => a.cancel());
      el.animate([
        { transform: `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(0deg) scale(1)`, opacity: 0.95 },
        { transform: `translate3d(${x + (trailFlip ? 7 : -7)}px,${y + 16}px,0) translate(-50%,-50%) rotate(${trailFlip ? 130 : -130}deg) scale(0.15)`, opacity: 0 },
      ], { duration: 620, easing: "cubic-bezier(.2,.8,.3,1)" });
    };

    const loop = () => {
      dx += (tx - dx) * 0.42;
      dy += (ty - dy) * 0.42;
      const gx = snapX === null ? tx : tx * 0.45 + snapX * 0.55;
      const gy = snapY === null ? ty : ty * 0.45 + snapY * 0.55;
      rx += (gx - rx) * 0.16;
      ry += (gy - ry) * 0.16;
      scale += (targetScale - scale) * 0.18;
      dot.style.transform = `translate3d(${dx}px, ${dy}px, 0) translate(-50%, -50%)`;
      ring.style.transform =
        `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      const settled =
        Math.abs(gx - rx) < 0.3 && Math.abs(gy - ry) < 0.3 &&
        Math.abs(targetScale - scale) < 0.005;
      if (!settled) {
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
    const show = (on) => {
      dot.style.opacity = on ? "1" : "0";
      ring.style.opacity = on ? "1" : "0";
    };

    const onMove = (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!seen) {
        seen = true;
        dx = rx = tx;
        dy = ry = ty;
      }
      const el = e.target;
      if (el.closest?.(TEXT_FIELD)) {
        /* Native text cursor takes over; custom cursor steps aside. */
        show(false);
        document.body.classList.add("premium-cursor-text");
        return;
      }
      document.body.classList.remove("premium-cursor-text");
      show(true);
      const hit = el.closest?.(INTERACTIVE);
      const labelled = el.closest?.("[data-cursor-label]");
      targetScale = labelled ? 2.1 : hit ? 1.55 : 1;
      if (labelled) {
        const r = labelled.getBoundingClientRect();
        snapX = r.left + r.width / 2; snapY = r.top + r.height / 2;
      } else { snapX = null; snapY = null; }
      const now = performance.now();
      if (now - lastTrail > 42 && Math.hypot(e.movementX || 0, e.movementY || 0) > 2) {
        lastTrail = now; spawnTrail(tx, ty);
      }
      const text = labelled?.getAttribute("data-cursor-label") || "";
      if (label.textContent !== text) label.textContent = text;
      ring.classList.toggle("cursor-ring-labelled", Boolean(text));
      kick();
    };
    const onDown = (e) => {
      if (e.target.closest?.(TEXT_FIELD)) return;
      targetScale *= 0.78;
      const ripple = document.createElement("span");
      ripple.className = "cursor-ripple";
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      document.body.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
      kick();
    };
    const onUp = () => {
      targetScale = Math.min(targetScale / 0.78, 2.1);
      kick();
    };
    const onLeave = () => show(false);
    const onEnter = () => { if (seen) show(true); };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        running = false;
      } else {
        kick();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.body.classList.remove("premium-cursor", "premium-cursor-text");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(raf);
      document.querySelectorAll(".cursor-ripple").forEach((r) => r.remove());
      trailPool.forEach((el) => el.remove());
    };
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true">
        <span className="cursor-ring-spin" />
        <span ref={labelRef} className="cursor-ring-label" />
      </div>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
