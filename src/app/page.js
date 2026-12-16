"use client";
import { Fragment, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  ArrowRight, Bot, CloudSun, FlaskConical, Leaf, Map as MapIcon, Mic,
  Microscope, Pill, Radar, Settings2, ShieldCheck, Sprout, WifiOff,
} from "lucide-react";

function HeroSceneFallback() {
  return (
    <div className="scene-card hero-fallback" style={{ height: 500 }} role="img"
      aria-label="Simulated greenhouse with drone and rover scouting crop rows">
      <svg viewBox="0 0 640 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="hf-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#123524" /><stop offset="1" stopColor="#07170d" />
          </linearGradient>
          <linearGradient id="hf-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22d3ee" stopOpacity=".5" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="640" height="500" fill="url(#hf-sky)" />
        {[0,1,2,3,4,5,6].map((i) => (
          <path key={i} d={`M ${40+i*14} 500 Q 320 ${-40+i*8} ${600-i*14} 500`} fill="none" stroke="#9fd8b4" strokeOpacity=".35" strokeWidth="2" />
        ))}
        {[0,1,2,3,4,5].map((r) => (
          <g key={r}>
            <rect x={70+r*8} y={330+r*28} width={500-r*16} height="14" rx="7" fill="#2e2118" />
            {Array.from({length:9}).map((_,c)=>(
              <circle key={c} cx={110+c*52+r*4} cy={322+r*28} r={13-r} fill={(r*9+c)%13===4?"#e8b13c":"#3f9e4d"} opacity=".95" />
            ))}
          </g>
        ))}
        <polygon points="430,120 360,350 510,350" fill="url(#hf-cone)" />
        <g stroke="#d9f99d" strokeWidth="5" strokeLinecap="round">
          <line x1="398" y1="104" x2="462" y2="104" /><line x1="430" y1="92" x2="430" y2="118" />
        </g>
        <ellipse cx="392" cy="100" rx="26" ry="6" fill="#a3e635" opacity=".8" />
        <ellipse cx="468" cy="100" rx="26" ry="6" fill="#a3e635" opacity=".8" />
        <rect x="408" y="108" width="44" height="20" rx="9" fill="#16281c" stroke="#a3e635" strokeWidth="2" />
        <circle cx="430" cy="132" r="8" fill="#22d3ee" />
        <g>
          <rect x="150" y="408" width="86" height="34" rx="12" fill="#16281c" stroke="#a3e635" strokeWidth="2.5" />
          <circle cx="172" cy="448" r="13" fill="#0b100d" stroke="#a3e635" strokeWidth="3" />
          <circle cx="216" cy="448" r="13" fill="#0b100d" stroke="#a3e635" strokeWidth="3" />
          <line x1="193" y1="408" x2="193" y2="372" stroke="#d9f99d" strokeWidth="4" />
          <circle cx="193" cy="364" r="9" fill="#a3e635" />
        </g>
        <circle cx="318" cy="378" r="17" fill="none" stroke="#f87171" strokeWidth="3" />
        <circle cx="318" cy="378" r="5" fill="#f87171" />
      </svg>
      <div className="hero-fallback-chips">
        <span className="chip">Drone + rover · <b>scripted simulation</b></span>
        <span className="chip warn">Flagged plants <b>live map</b></span>
        <span className="chip"><b>95.35%</b> PlantVillage held-out accuracy</span>
      </div>
    </div>
  );
}
const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), {
  ssr: false,
  loading: () => <HeroSceneFallback />,
});

/* status: "live" = working in the platform today, "next" = honestly
 * still to come. Copy is present tense for live features only. */
const FEATURES = [
  { icon: Microscope, title: "Vision AI disease detection", tag: "Live · on-device model", status: "live",
    body: "A leaf photo is classified on-device against 38 crop–disease classes, with confidence shown and an experimental discolouration signal, not a clinical grade. Low-confidence photos are rejected with guidance to retake, instead of guessing." },
  { icon: Bot, title: "AI crop assistant chatbot", tag: "Live · ask in English or Roman Urdu", status: "live",
    body: "Type to the chatbot about a diagnosis, treatment or outbreak risk and get a grounded answer in simple English or Roman Urdu — the Chat button, bottom-right. Answers are grounded in the verified treatment knowledge base; chemical dosage is never invented — the assistant points to the registered product label and a local expert." },
  { icon: Pill, title: "Verified treatment guidance", tag: "Live · knowledge base + AI explanation", status: "live",
    body: "Verified knowledge-base entries for all 38 classes — symptoms, prevention and cultural controls with cited sources — are matched to the detected disease and explained in English and Roman Urdu. No dosage invented — follow registered product label + local agriculture expert." },
  { icon: CloudSun, title: "Weather outbreak risk", tag: "Live · live weather + scan history", status: "live",
    body: "Live humidity, rainfall and temperature combine with your recent detections to score outbreak risk transparently — formula shown in the dashboard — so treatment happens before disease spreads, not after." },
  { icon: Settings2, title: "Automation & alert channels", tag: "Configurable · needs your webhook / email keys", status: "live",
    body: "Scan reports and outbreak alerts fan out through automation channels you configure — n8n webhook, email report and WhatsApp share link work today; hands-free sending needs your own email/WhatsApp accounts and keys." },
  { icon: WifiOff, title: "Offline-first scanning", tag: "Live · on-device inference", status: "live",
    body: "On-device inference works offline once the model is cached; weather and history sync need connectivity. Results queue on the device, then sync to the farmer's PostgreSQL account history once they sign in and reconnect — authentication and database are live via Supabase." },
  { icon: Radar, title: "Robotic greenhouse scout", tag: "Live · 3D drone + rover simulation", status: "live",
    body: "A simulated drone and ground rover patrol greenhouse rows, scan each plant and build one simulated infection map — the digital twin of how autonomous scouting would work in a real greenhouse." },
  { icon: Mic, title: "Urdu voice assistant", tag: "Live · hands-free in the field", status: "live",
    body: "A separate voice assistant — the Voice button, bottom-right. Farmers ask by voice in Urdu or English, hear the answer spoken aloud, and can open scan, scout, reports or dashboard by voice command." },
  { icon: FlaskConical, title: "AI Lab — model performance", tag: "Live · measured evaluation", status: "live",
    body: "Per-class precision, recall and F1 for all 38 classes, top confusion pairs, the confidence-rejection trade-off and plainly stated limitations — proof the model was trained and tested honestly." },
  { icon: MapIcon, title: "Regional outbreak map & expert verification", tag: "Next · community early warning", status: "next",
    body: "Anonymised detections will build a live regional map so one farmer's confirmed disease warns nearby fields, and uncertain cases will route to an agriculture expert whose verdict corrects the record." },
];

const FLOW = [
  ["01", "Capture", "The farmer photographs a single leaf. An on-device quality check confirms the leaf fills the frame and is in focus."],
  ["02", "Detect", "The vision model classifies the disease and estimates an experimental discolouration severity signal — or honestly rejects a low-confidence photo."],
  ["03", "Treat", "A verified treatment entry is explained in Roman Urdu, by text, chatbot and voice — no dosage invented — follow registered product label + local agriculture expert."],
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

    const ctx = gsap.context(() => {
      // Hero entrance — staggered rise with a soft blur settle.
      gsap.fromTo(".hero-anim",
        { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.85, stagger: 0.08, ease: "power3.out", delay: 0.08 });
      gsap.fromTo(".hero-scene",
        { y: 60, rotateX: 6, scale: 0.975 },
        { y: 0, rotateX: 0, scale: 1, duration: 1.2, ease: "power3.out", delay: 0.25, clearProps: "transform" });

      // Scroll progress bar
      gsap.fromTo("#progressbar", { scaleX: 0 }, {
        scaleX: 1, ease: "none",
        scrollTrigger: { trigger: document.body, start: "top top", end: "bottom bottom", scrub: 0.3 },
      });

      // Reveal on scroll — grouped stagger for card grids, singles elsewhere.
      gsap.utils.toArray(".reveal-group").forEach((group) => {
        gsap.fromTo(group.querySelectorAll(".reveal"),
          { opacity: 0, y: 44, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.85, stagger: 0.08, ease: "power3.out", clearProps: "transform",
          scrollTrigger: { trigger: group, start: "top 88%", once: true },
        });
      });
      gsap.utils.toArray(".reveal").forEach((el) => {
        if (el.closest(".reveal-group")) return;
        gsap.fromTo(el, { opacity: 0, y: 48 }, {
          opacity: 1, y: 0, duration: 0.9, ease: "power3.out", clearProps: "transform",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });

      // Parallax (transform-only scrub, cheap): hero scene drifts slower
      gsap.to(".hero-scene-inner", { y: 40, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
      gsap.utils.toArray(".sec-head").forEach((el) => {
        gsap.fromTo(el, { x: -26 }, { x: 0, ease: "none",
          scrollTrigger: { trigger: el, start: "top 92%", end: "top 55%", scrub: 0.5 } });
      });
      // Flow cards slide in horizontally staggered
      gsap.fromTo(".flow-card", { opacity: 0, x: 60 }, { opacity: 1, x: 0, duration: 0.8,
        stagger: 0.1, ease: "power3.out", clearProps: "transform",
        scrollTrigger: { trigger: ".flow-track", start: "top 88%", once: true } });

      // Infinite marquee, speed reacts to scroll velocity.
      const track = document.querySelector(".marquee-track");
      if (track) {
        track.innerHTML += track.innerHTML;
        gsap.to(track, { xPercent: -50, duration: 34, ease: "none", repeat: -1 });
      }

      ScrollTrigger.refresh();
      const refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 600);
      window.addEventListener("load", () => ScrollTrigger.refresh());
      return () => clearTimeout(refreshTimer);
    }, rootRef);

    // Pointer tilt on the hero scene + feature cards (fine pointers only).
    const tiltCleanups = [];
    if (finePointer) {
      const addTilt = (el, maxDeg) => {
        if (!el) return;
        let tiltRaf = 0;
        const onMove = (e) => {
          if (tiltRaf) return;
          tiltRaf = requestAnimationFrame(() => { tiltRaf = 0; });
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
        el.addEventListener("pointermove", onMove, { passive: true });
        el.addEventListener("pointerleave", onLeave);
        tiltCleanups.push(() => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
        });
      };
      addTilt(rootRef.current?.querySelector(".hero-scene"), 5);
      
    }

    return () => {
      tiltCleanups.forEach((fn) => fn());
      io?.disconnect();
ctx.revert();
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
            <span className="eyebrow hero-anim"><Sprout size={14} aria-hidden="true" /> AI for farmers · On-device inference offline · Urdu voice</span>
            <h1 className="hero-anim">
              See crop disease <span className="grad">before it spreads.</span>
            </h1>
            <p className="lede hero-anim">
              Photograph a leaf, get the disease and verified treatment guidance — then ask the
              AI assistant anything about it, while a robotic scout maps infection across the
              greenhouse (simulated scout). On-device inference works offline; weather and history sync need connectivity.
            </p>
            <div className="hero-cta hero-anim">
              <Button asChild size="lg"><Link href="/scan" data-cursor-label="Scan"><Microscope size={18} aria-hidden="true" /> Scan a leaf</Link></Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/scout" data-cursor-label="Watch"><Radar size={18} aria-hidden="true" /> Watch the drone &amp; rover scout</Link>
              </Button>
            </div>
            <div className="hero-links hero-anim">
              <Link href="/ai-lab">AI Lab — model performance</Link>
              <Link href="/reports">Scan reports</Link>
              <Link href="/dashboard">Farmer dashboard</Link>
              <span className="chip" style={{ alignSelf: "center" }}>
                <Bot size={14} aria-hidden="true" /> <b>Chatbot</b> and <Mic size={14} aria-hidden="true" /> <b>Voice assistant</b>: separate buttons, bottom-right
              </span>
            </div>
            <div className="hero-metric hero-anim">
              <div className="big">95.35%</div>
              <p>
                <b>What this means:</b> the model correctly identified{" "}
                <b>10,439 of 10,948 test leaf images it had never seen during training</b> (38
                PlantVillage classes, macro F1 0.9441).{" "}
                <span className="caveat">
                  Accuracy on PlantVillage held-out test set (controlled backgrounds); field validation pending — so low-confidence scans are rejected, never guessed.
                </span>
              </p>
              <Progress value={95.35} aria-label="Measured accuracy 95.35 percent" className="hero-metric-progress" />
            </div>
            <div className="scroll-cue hero-anim" aria-hidden="true">
              <i /> Scroll to explore
            </div>
          </div>
          <div className="hero-scene">
            <div className="hero-scene-inner">
              <GreenhouseScene height={500} />
            </div>
          </div>
        </div>
        <div className="wrap hero-flow-wrap">
            <div className="core-flow" aria-label="How it works">
              {[
                [Leaf, "Upload a leaf", "One clear leaf photo, on-device quality check"],
                [Microscope, "Detect disease", "Trained model, confidence shown, low confidence rejected"],
                [Pill, "Understand treatment", "Verified guidance in English and Roman Urdu"],
                [ShieldCheck, "Prevent spread", "Weather outbreak-risk score and alerts"],
              ].map(([Icon, title, body], i, arr) => (
                <Fragment key={title}>
                  <div className="core-flow-step">
                    <Icon size={22} aria-hidden="true" />
                    <b>{title}</b>
                    <span>{body}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <ArrowRight className="core-flow-arrow" size={20} aria-hidden="true" key={`${title}-arrow`} />
                  )}
                </Fragment>
              ))}
            </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {["Leaf disease detection", "AI crop chatbot", "Verified treatment guidance", "Weather outbreak risk",
            "Offline scanning", "Robotic scouting", "Automation alerts", "Urdu voice assistant"].map((s) => (
            <span key={s}><b>—</b> {s}</span>
          ))}
        </div>
      </div>

      <section>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">Measured, not claimed</span>
            <h2>Trained on real plant pathology data — and tested honestly</h2>
            <p>
              Shown all 10,948 PlantVillage test leaf images it had never seen during training, the
              model named the correct class for 10,439 of them — that is the 95.35%, on PlantVillage held-out test set (controlled backgrounds); field validation pending.{" "}
              <Link href="/ai-lab" style={{ color: "var(--lime)", fontWeight: 700 }}>
                See per-class metrics, confusion pairs and limitations in the AI Lab →
              </Link>
            </p>
          </div>
          <Separator className="sec-separator" />
          <div className="stats reveal-group">
            <div className="stat reveal"><div className="num count" data-target="95.35" data-decimals="2" data-suffix="%">95.35%</div><div className="lbl">on PlantVillage held-out test set (controlled backgrounds); field validation pending (macro F1 0.9441)</div></div>
            <div className="stat reveal"><div className="num count" data-target="10948">10,948</div><div className="lbl">held-out test leaf images, never seen during training</div></div>
            <div className="stat reveal"><div className="num count" data-target="38">38</div><div className="lbl">crop–disease classes across 14 species, including healthy leaves</div></div>
            <div className="stat reveal"><div className="num count" data-target="54304">54,304</div><div className="lbl">labelled leaf images in the PlantVillage dataset (CC0)</div></div>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 20 }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">What the platform does</span>
            <h2>Disease detection and treatment at the centre — everything else extends it</h2>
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
                <div className="icon" aria-hidden="true"><f.icon size={26} /></div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <span className={`tag ${f.status}`}>{f.tag}</span>
              </article>
            ))}
          </div>
          <Alert className="reveal" style={{ marginTop: 18 }}>
            <AlertTitle>Honest scope</AlertTitle>
            <AlertDescription>Detection and treatment guidance are live today. Regional outbreak map and expert verification are labelled Next — not claimed as working.</AlertDescription>
          </Alert>
          <article className="card reveal" style={{ marginTop: 18 }}>
            <div className="icon" aria-hidden="true"><Sprout size={26} /></div>
            <h3>Phase 2 roadmap: wheat, rice, cotton, sugarcane — not supported yet</h3>
            <p>These major local crops are not in the current 38 PlantVillage classes, so the model cannot diagnose them today. They are the Phase 2 expansion target, pending suitable labelled data and field validation.</p>
            <span className="tag next">Next · not supported yet</span>
          </article>
        </div>
      </section>

      <section className="flow-pin" style={{ overflow: "hidden" }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow">How a scan flows</span>
            <h2>Photo → diagnosis → treatment → alert</h2>
          </div>
          <div className="flow-track" style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
            {FLOW.map(([n, t, b]) => (
              <div className="card flow-card" key={n} style={{ flex: "1 1 300px", maxWidth: 380 }}>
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
              <Button asChild size="lg"><Link href="/scan"><Microscope size={18} aria-hidden="true" /> Open leaf scan</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/scout"><Radar size={18} aria-hidden="true" /> Open robotic scout</Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="/dashboard">Open dashboard</Link></Button>
            </div>
            <p className="hero-note" style={{ marginTop: 20 }}>
              <Link href="/ai-lab" style={{ color: "var(--lime)", fontWeight: 700 }}>
                AI Lab: how the model was trained, tested and where it is weakest →
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
