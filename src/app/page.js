"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), { ssr: false });

/* status: "live" = working in the platform today, "next" = honestly
 * still to come. Copy is present tense for live features only. */
const FEATURES = [
  { icon: "🔬", title: "Vision AI disease detection", tag: "Live · on-device model", status: "live",
    body: "A leaf photo is classified on-device against 38 crop–disease classes, with confidence shown and a severity signal estimated from discolouration. Low-confidence photos are rejected with guidance to retake, instead of guessing." },
  { icon: "💬", title: "AI crop assistant chatbot", tag: "Live · ask in English or Roman Urdu", status: "live",
    body: "Type to the chatbot about a diagnosis, treatment or outbreak risk and get a grounded answer in simple English or Roman Urdu — the 💬 Chat button, bottom-right. Answers are grounded in the verified treatment knowledge base; chemical dosage is never invented — the assistant points to the registered product label and a local expert." },
  { icon: "💊", title: "Verified treatment guidance", tag: "Live · knowledge base + AI explanation", status: "live",
    body: "Verified knowledge-base entries for all 38 classes — symptoms, prevention and cultural controls with cited sources — are matched to the detected disease and explained in English and Roman Urdu. Chemical dosage is deliberately not guessed: follow the registered label and local expert advice." },
  { icon: "🌦️", title: "Weather outbreak risk", tag: "Live · live weather + scan history", status: "live",
    body: "Live humidity, rainfall and temperature combine with your recent detections to score outbreak risk transparently — formula shown in the dashboard — so treatment happens before disease spreads, not after." },
  { icon: "⚙️", title: "Automation & alert channels", tag: "Live · configurable channels", status: "live",
    body: "Scan reports and outbreak alerts fan out through configurable automation channels — email reports, WhatsApp alerts and n8n workflow webhooks — enabled per deployment with the farmer's own accounts and keys." },
  { icon: "📴", title: "Offline-first scanning", tag: "Live · on-device inference", status: "live",
    body: "The vision model runs inside the browser, so a scan in the field works without internet. Results queue on the device for reports and alerts, then sync to the farmer's PostgreSQL account history when Supabase is connected and they are signed in (demo mode until keys are connected)." },
  { icon: "🤖", title: "Robotic greenhouse scout", tag: "Live · 3D drone + rover simulation", status: "live",
    body: "A simulated drone and ground rover patrol greenhouse rows, scan each plant and build one live infection map — the digital twin of how autonomous scouting would work in a real greenhouse." },
  { icon: "🎙️", title: "Urdu voice assistant", tag: "Live · hands-free in the field", status: "live",
    body: "A separate voice assistant — the 🎙️ Voice button, bottom-right. Farmers ask by voice in Urdu or English, hear the answer spoken aloud, and can open scan, scout, reports or dashboard by voice command." },
  { icon: "🗺️", title: "Regional outbreak map & expert verification", tag: "Next · community early warning", status: "next",
    body: "Anonymised detections will build a live regional map so one farmer's confirmed disease warns nearby fields, and uncertain cases will route to an agriculture expert whose verdict corrects the record." },
];

const FLOW = [
  ["01", "Capture", "The farmer photographs a single leaf. An on-device quality check confirms the leaf fills the frame and is in focus."],
  ["02", "Detect", "The vision model classifies the disease and estimates a severity signal — or honestly rejects a low-confidence photo."],
  ["03", "Treat", "A verified treatment entry is explained in Roman Urdu, by text, chatbot and voice — dosage always from the registered label, never guessed."],
  ["04", "Record", "The scan joins the farmer's history and reports, feeding weather-based outbreak risk scoring."],
  ["05", "Alert", "When weather and history signal an outbreak, automation sends the alert through the configured email, WhatsApp or n8n channels."],
  ["06", "Ask", "The farmer asks the AI assistant follow-ups — how to control it, when to re-check, how serious it is — grounded in the verified treatment entry."],
];

export default function Home() {
  const rootRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    // Counters: correct final values are already rendered in markup, so
    // stats are truthful with no JS at all. Animation only counts up to
    // that same value; reduced-motion users keep the static value.
    const formatCount = (el, v) => {
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const suffix = el.dataset.suffix || "";
      return v.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }) + suffix;
    };
    const counters = Array.from(rootRef.current?.querySelectorAll(".count") || []);
    const animateCount = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      const target = parseFloat(el.dataset.target);
      if (reduced) { el.textContent = formatCount(el, target); return; }
      const obj = { v: 0 };
      gsap.to(obj, {
        v: target, duration: 1.8, ease: "power2.out",
        onUpdate: () => { el.textContent = formatCount(el, obj.v); },
        onComplete: () => { el.textContent = formatCount(el, target); },
      });
    };
    let io;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { animateCount(entry.target); io.unobserve(entry.target); }
        });
      }, { threshold: 0.35 });
      counters.forEach((el) => io.observe(el));
    } else {
      counters.forEach(animateCount);
    }

    if (reduced) {
      // CSS already forces .reveal visible under reduced motion.
      return () => io?.disconnect();
    }

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // Hero entrance — staggered rise with a soft blur settle.
      gsap.fromTo(".hero-anim",
        { y: 56, opacity: 0, filter: "blur(6px)" },
        { y: 0, opacity: 1, filter: "blur(0px)", duration: 1.1, stagger: 0.11, ease: "power3.out", delay: 0.12 });
      gsap.fromTo(".hero-scene",
        { y: 90, opacity: 0, rotateX: 9, scale: 0.965 },
        { y: 0, opacity: 1, rotateX: 0, scale: 1, duration: 1.35, ease: "power3.out", delay: 0.3 });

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

      // Reveal on scroll — grouped stagger for card grids, singles elsewhere.
      gsap.utils.toArray(".reveal-group").forEach((group) => {
        gsap.to(group.querySelectorAll(".reveal"), {
          opacity: 1, y: 0, duration: 0.9, stagger: 0.09, ease: "power3.out",
          scrollTrigger: { trigger: group, start: "top 84%" },
        });
      });
      gsap.utils.toArray(".reveal").forEach((el) => {
        if (el.closest(".reveal-group")) return;
        gsap.to(el, {
          opacity: 1, y: 0, duration: 0.95, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%" },
        });
      });

      // Infinite marquee, speed reacts to scroll velocity.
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

      // Pinned horizontal flow (desktop); natural wrap/stack below that.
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

      // Gentle idle float on the hero metric card.
      gsap.to(".hero-metric", {
        y: -5, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.6,
      });
    }, rootRef);

    // Pointer tilt on the hero scene + feature cards (fine pointers only).
    const tiltCleanups = [];
    if (finePointer) {
      const addTilt = (el, maxDeg) => {
        if (!el) return;
        const onMove = (e) => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          gsap.to(el, {
            rotateY: px * maxDeg, rotateX: -py * maxDeg,
            transformPerspective: 1100, duration: 0.5, ease: "power2.out",
          });
        };
        const onLeave = () =>
          gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "power3.out" });
        el.addEventListener("pointermove", onMove);
        el.addEventListener("pointerleave", onLeave);
        tiltCleanups.push(() => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
        });
      };
      addTilt(rootRef.current?.querySelector(".hero-scene"), 5);
      rootRef.current?.querySelectorAll("[data-tilt]").forEach((el) => addTilt(el, 4));
    }

    return () => {
      tiltCleanups.forEach((fn) => fn());
      io?.disconnect();
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  return (
    <main ref={rootRef}>
      <noscript>
        <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow hero-anim">🌱 AI for farmers · Works offline · Urdu voice</span>
            <h1 className="hero-anim">
              See crop disease <span className="grad">before it spreads.</span>
            </h1>
            <p className="lede hero-anim">
              Photograph a leaf, get the disease, its severity and a treatment plan scaled to your
              land — then ask the AI assistant anything about it, while a robotic scout maps
              infection across the greenhouse. Built to keep working in the field, even without
              internet.
            </p>
            <div className="hero-cta hero-anim">
              <Button asChild size="lg"><Link href="/scan" data-cursor-label="Scan">🔬 Scan a leaf</Link></Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/scout" data-cursor-label="Watch">🚁 Watch the drone &amp; rover scout</Link>
              </Button>
            </div>
            <div className="hero-links hero-anim">
              <Link href="/reports">📊 Scan reports</Link>
              <Link href="/dashboard">🧑‍🌾 Farmer dashboard</Link>
              <span className="chip" style={{ alignSelf: "center" }}>
                💬 <b>Chatbot</b> and 🎙️ <b>Voice assistant</b>: separate buttons, bottom-right
              </span>
            </div>
            <div className="hero-metric hero-anim">
              <div className="big">95.37%</div>
              <p>
                <b>What this means:</b> the model correctly identified{" "}
                <b>2,143 of 2,247 test leaf images it had never seen during training</b> (38
                PlantVillage classes, macro F1 0.9531).{" "}
                <span className="caveat">
                  Honest caveat: lab photos on plain backgrounds; field accuracy will be lower,
                  so low-confidence scans are rejected, never guessed.
                </span>
              </p>
            </div>
            <div className="scroll-cue hero-anim" aria-hidden="true">
              <i /> Scroll to explore
            </div>
          </div>
          <div className="hero-scene" data-parallax="-0.35">
            <GreenhouseScene height={470} />
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {["Leaf disease detection", "AI crop chatbot", "Verified treatment guidance", "Weather outbreak risk",
            "Offline scanning", "Robotic scouting", "Automation alerts", "Urdu voice assistant"].map((s) => (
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
              In plain words: shown 2,247 PlantVillage test leaf images it had never seen during
              training, the model named the correct class for 2,143 of them — that is the 95.37%.
              That accuracy is on controlled-background lab photos; real field
              photos will score lower, which is exactly why low-confidence scans are rejected instead
              of guessed.
            </p>
          </div>
          <div className="stats reveal-group">
            <div className="stat reveal"><div className="num count" data-target="95.37" data-decimals="2" data-suffix="%">95.37%</div><div className="lbl">correctly identified 2,143 of 2,247 unseen test images (macro F1 0.9531)</div></div>
            <div className="stat reveal"><div className="num count" data-target="2247">2,247</div><div className="lbl">held-out test leaf images, never seen during training</div></div>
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
            <p>
              Every layer is designed around a single moment: a farmer standing in the field, holding
              a phone, needing a trustworthy answer.{" "}
              <Badge variant="success">Live</Badge> features work in the platform today;{" "}
              <Badge variant="warning">Next</Badge> is labelled honestly.
            </p>
          </div>
          <div className="cards reveal-group">
            {FEATURES.map((f) => (
              <article className="card reveal" key={f.title} data-tilt>
                <div className="icon" aria-hidden="true">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <span className={`tag ${f.status}`}>{f.tag}</span>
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
          <div className="flow-track" style={{ display: "flex", gap: 18, width: "max-content", maxWidth: "100%" }}>
            {FLOW.map(([n, t, b]) => (
              <div className="card flow-card" key={n} style={{ width: 330, maxWidth: "86vw", flexShrink: 0 }}>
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
              Upload a leaf photo for a real on-device diagnosis and treatment plan, ask the AI
              assistant about it, watch the drone and rover scout patrol the greenhouse, and
              explore your scan reports and farmer dashboard.
            </p>
            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <Button asChild size="lg"><Link href="/scan">🔬 Open leaf scan</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/scout">🚁 Open robotic scout</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/dashboard">Open dashboard</Link></Button>
            </div>
            <p className="hero-note" style={{ marginTop: 20 }}>
              💬 Chatbot and 🎙️ voice assistant are one tap away — separate Chat and Voice
              buttons at the bottom-right of every page.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
