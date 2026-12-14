"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), { ssr: false });

const FEATURES = [
  { icon: "🔬", title: "Vision AI disease detection", tag: "On-device model",
    body: "A leaf photo is classified on-device against crop disease classes, with confidence shown and a severity signal estimated from discolouration. Low-confidence photos are rejected with guidance to retake, instead of guessing." },
  { icon: "💊", title: "Treatment guidance", tag: "Next phase · knowledge base + AI explanation",
    body: "Verified treatment entries are matched to the detected disease and scaled to land size, then explained in simple English and Roman Urdu — dosage always comes from the knowledge base, never invented by a language model." },
  { icon: "📴", title: "Offline-first scanning", tag: "On-device inference",
    body: "The vision model runs inside the browser, so a scan in the field works without internet. Results queue on the device and sync to the farmer's history when a connection returns." },
  { icon: "🤖", title: "Robotic greenhouse scout", tag: "Live 3D simulation",
    body: "A simulated rover patrols greenhouse rows, scans each plant and builds a live infection map — the digital twin of how autonomous scouting would work in a real greenhouse." },
  { icon: "🌦️", title: "Outbreak & yield-loss risk", tag: "Next phase · weather + history",
    body: "Humidity, rainfall and past detections feed a risk model that warns when conditions favour disease spread, so treatment happens before an outbreak, not after." },
  { icon: "🎙️", title: "Urdu voice assistant", tag: "Hands-free in the field",
    body: "Farmers can ask by voice in Urdu or English — open a scan, hear the result, check risk — using the browser's speech recognition with a typed fallback." },
  { icon: "✉️", title: "AI email reports & alerts", tag: "Planned · email automation channel",
    body: "Scan results become a clear AI-written crop health report by email, and outbreak warnings are pushed the moment risk crosses a threshold — alongside WhatsApp and workflow automation channels." },
  { icon: "🗺️", title: "Regional outbreak map", tag: "Next phase · community early warning",
    body: "Anonymised detections build a live regional map, so one farmer's confirmed disease becomes an early warning for every nearby field." },
  { icon: "👨‍🌾", title: "Expert verification", tag: "Next phase · human in the loop",
    body: "Low-confidence or high-severity cases route to an agriculture expert. Their verdict corrects the record and becomes training signal for the next model version." },
];

export default function Home() {
  const rootRef = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Hero entrance
      gsap.fromTo(".hero-anim", { y: 56, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.1, stagger: 0.12, ease: "power3.out", delay: 0.15 });
      gsap.fromTo(".hero-scene", { y: 80, opacity: 0, rotateX: 8 },
        { y: 0, opacity: 1, rotateX: 0, duration: 1.3, ease: "power3.out", delay: 0.35 });

      // Scroll progress bar
      gsap.to("#progressbar", {
        width: "100%", ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 },
      });

      // Parallax layers
      gsap.utils.toArray("[data-parallax]").forEach((el) => {
        gsap.to(el, {
          y: () => parseFloat(el.dataset.parallax) * 120, ease: "none",
          scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });

      // Reveal on scroll
      gsap.utils.toArray(".reveal").forEach((el) => {
        gsap.to(el, {
          opacity: 1, y: 0, duration: 0.95, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%" },
        });
      });

      // Animated counters. The correct final value is rendered as the
      // initial text in the markup, so the stats are truthful even if
      // animation never runs; when a counter scrolls into view it
      // counts up from 0 and lands exactly on that same value.
      const formatCount = (el, v) => {
        const decimals = parseInt(el.dataset.decimals || "0", 10);
        const suffix = el.dataset.suffix || "";
        return v.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }) + suffix;
      };
      const counters = gsap.utils.toArray(".count");
      const animateCount = (el) => {
        if (el.dataset.counted) return;
        el.dataset.counted = "1";
        const target = parseFloat(el.dataset.target);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: target, duration: 1.8, ease: "power2.out",
          onUpdate: () => { el.textContent = formatCount(el, obj.v); },
          onComplete: () => { el.textContent = formatCount(el, target); },
        });
      };
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) { animateCount(entry.target); io.unobserve(entry.target); }
          });
        }, { threshold: 0.35 });
        counters.forEach((el) => io.observe(el));
      } else {
        counters.forEach(animateCount);
      }

      // Infinite marquee, speed reacts to scroll
      const track = document.querySelector(".marquee-track");
      if (track) {
        track.innerHTML += track.innerHTML;
        const tween = gsap.to(track, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
        ScrollTrigger.create({
          onUpdate: (self) => {
            const v = Math.min(Math.abs(self.getVelocity()) / 900, 4);
            gsap.to(tween, { timeScale: 1 + v, duration: 0.3, overwrite: true });
          },
        });
      }

      // Pinned horizontal flow
      const flowTrack = document.querySelector(".flow-track");
      if (flowTrack && window.innerWidth > 920) {
        gsap.to(flowTrack, {
          x: () => -(flowTrack.scrollWidth - window.innerWidth * 0.9),
          ease: "none",
          scrollTrigger: {
            trigger: ".flow-pin", start: "top 18%",
            end: () => "+=" + (flowTrack.scrollWidth - window.innerWidth * 0.9),
            scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
          },
        });
      }
    }, rootRef);

    return () => { ctx.revert(); gsap.ticker.remove(raf); lenis.destroy(); };
  }, []);

  return (
    <main ref={rootRef}>
      <noscript>
        <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <section className="hero" style={{ paddingTop: 150 }}>
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow hero-anim">🌱 AI for farmers · Works offline · Urdu voice</span>
            <h1 className="hero-anim">
              See crop disease <span className="grad">before it spreads.</span>
            </h1>
            <p className="lede hero-anim">
              Photograph a leaf, get the disease, its severity and a treatment plan scaled to your
              land — while a robotic scout maps infection across the greenhouse. Built to keep
              working in the field, even without internet.
            </p>
            <div className="hero-cta hero-anim">
              <Link href="/scan" className="btn">🔬 Scan a leaf</Link>
              <Link href="/scout" className="btn ghost">🤖 Watch the robotic scout</Link>
            </div>
            <p className="hero-note hero-anim">
              <b>Live model:</b> diagnoses are generated on-device in your browser — offline-capable,
              with optional backend verification. Low-confidence photos are rejected with retake
              guidance instead of a guessed answer.
            </p>
          </div>
          <div className="hero-scene" data-parallax="-0.35">
            <GreenhouseScene height={470} />
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {["Leaf disease detection", "Severity mapping", "Treatment by land size", "Offline scanning",
            "Robotic scouting", "Outbreak alerts", "Urdu voice assistant", "Expert verification"].map((s) => (
            <span key={s}><b>✦</b> {s}</span>
          ))}
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">Measured, not claimed</span>
            <h2>Trained on real plant pathology data — and tested honestly</h2>
            <p>
              The shipped on-device model was measured on 2,247 held-out PlantVillage test images it
              never trained on. That accuracy is on controlled-background lab photos; real field
              photos will score lower, which is exactly why low-confidence scans are rejected instead
              of guessed.
            </p>
          </div>
          <div className="stats">
            <div className="stat reveal"><div className="num count" data-target="95.37" data-decimals="2" data-suffix="%">95.37%</div><div className="lbl">measured test accuracy of the shipped on-device model (macro F1 0.9531)</div></div>
            <div className="stat reveal"><div className="num count" data-target="2247">2,247</div><div className="lbl">held-out test images, never used for training</div></div>
            <div className="stat reveal"><div className="num count" data-target="38">38</div><div className="lbl">crop–disease classes across 14 species, including healthy leaves</div></div>
            <div className="stat reveal"><div className="num count" data-target="54304">54,304</div><div className="lbl">labelled leaf images in the PlantVillage dataset (CC0)</div></div>
          </div>
          <p className="hero-note reveal" style={{ marginTop: 16 }}>
            Honest limit: PlantVillage leaves are photographed on plain backgrounds under controlled
            light, so 95.37% is a lab-photo benchmark — field accuracy will be lower. Confirm
            important diagnoses with an agriculture expert.
          </p>
        </div>
      </section>

      <section style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">What the platform does</span>
            <h2>One platform, from leaf photo to field decision</h2>
            <p>Every layer is designed around a single moment: a farmer standing in the field, holding a phone, needing a trustworthy answer.</p>
          </div>
          <div className="cards">
            {FEATURES.map((f) => (
              <article className="card reveal" key={f.title}>
                <div className="icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <span className="tag">{f.tag}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="flow-pin" style={{ overflow: "hidden" }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">How a scan flows</span>
            <h2>Photo → diagnosis → treatment → alert</h2>
          </div>
          <div className="flow-track" style={{ display: "flex", gap: 18, width: "max-content" }}>
            {[
              ["01", "Capture", "The farmer photographs a single leaf. An on-device quality check confirms the leaf fills the frame and is in focus."],
              ["02", "Detect", "The vision model classifies the disease, marks the affected area and estimates severity — or honestly rejects a low-confidence photo."],
              ["03", "Treat", "A verified treatment entry is scaled to the farmer's land size and explained in Roman Urdu, by text and voice."],
              ["04", "Record", "The scan joins the farmer's history and the regional outbreak map, feeding risk prediction for nearby fields."],
              ["05", "Alert", "When weather and history signal an outbreak, automation sends an alert to affected farmers before spread accelerates."],
              ["06", "Verify", "Uncertain cases can be routed to an agriculture expert, whose correction improves the system over time."],
            ].map(([n, t, b]) => (
              <div className="card" key={n} style={{ width: 330, flexShrink: 0 }}>
                <div className="n" style={{ color: "var(--lime)", fontWeight: 800, letterSpacing: ".16em", fontSize: 13 }}>{n}</div>
                <h3 style={{ marginTop: 10 }}>{t}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 30 }}>
        <div className="wrap">
          <div className="cta reveal">
            <h2>Try the experience</h2>
            <p>
              Upload a leaf photo for a real on-device diagnosis, watch the drone and rover scout
              patrol the greenhouse, and explore your scan reports and farmer dashboard.
            </p>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/scan" className="btn">Open leaf scan</Link>
              <Link href="/dashboard" className="btn ghost">Open dashboard</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
