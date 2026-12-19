"use client";
import TabVideo from "@/components/TabVideo";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BellRing, Bot, Camera, Map as MapIcon, Microscope, Radar,
} from "lucide-react";

const WORKFLOW = [
  [Radar, "Drone surveys", "Aerial scan tour covers every greenhouse row from above."],
  [Bot, "Rover inspects", "Ground rover checks plants close-up — autonomous patrol, or switch to Manual drive and steer it yourself with W A S D."],
  [Camera, "Camera captures leaf", "Leaf images are captured plant by plant."],
  [Microscope, "AI classifies captured leaf", "When a scout reaches a flagged plant, the same on-device ONNX model classifies its leaf photo live in the capture panel."],
  [MapIcon, "Infection map updates", "Detections pin onto one shared map for treatment planning."],
  [BellRing, "Farmer alert", "Weather risk + detections trigger email, WhatsApp or n8n alerts."],
];

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), { ssr: false });

const CAMERA_KEYS = [
  { key: "1", label: "Rover camera", hint: "ground-level, between the rows" },
  { key: "2", label: "Drone aerial", hint: "banking scan tour from above" },
  { key: "3", label: "Top-down map", hint: "whole-greenhouse infection view" },
];

export default function ScoutPage() {
  return (
    <main className="page">
      <TabVideo src="/video/scout-overview.mp4" poster="/video/scout-overview-poster.jpg" title="Watch: Robotic Scout simulation overview (15 seconds)" />
      <div className="wrap">
        <span className="eyebrow">Drone + rover scouting · 3D simulation</span>
        <h1>Two scouts, one<br /><span className="grad-text">infection map.</span></h1>
        <p className="lede" style={{ maxWidth: 780 }}>
          Drone aerial survey + rover ground inspection, one shared infection map.
          Rover autonomous bhi hai aur <b>Manual drive</b> mein <b>W A S D</b> / on-screen
          buttons se khud bhi chala sakte hain. Flagged plant par pohanchte hi asal
          on-device model us ki leaf photo classify karta hai.
        </p>

        <div className="scout-keys" aria-label="Camera controls">
          {CAMERA_KEYS.map((c) => (
            <span className="scout-key" key={c.key}>
              <span className="kbd" aria-hidden="true">{c.key}</span>
              <span><b>{c.label}</b> — {c.hint}</span>
            </span>
          ))}
          <span className="scout-key"><span><b>Drag</b> to orbit · scroll to zoom</span></span>
        </div>

        <div className="scout-steps" aria-label="How robotic scouting connects to the AI">
          {WORKFLOW.map(([Icon, title, body], i) => (
            <div className="scout-step" key={title}>
              <div className="n">STEP {i + 1}</div>
              <Icon size={24} aria-hidden="true" />
              <b>{title}</b>
              <span>{body}</span>
            </div>
          ))}
        </div>
        <p className="lede" style={{ fontSize: 14.5, maxWidth: 820, marginBottom: 22 }}>
          Honest scope: plant positions, infection map and telemetry are a
          <b> simulated scenario</b> — no physical robot is connected. The leaf captures are
          real PlantVillage held-out test images and the <b>same ONNX model as Leaf Scan</b>
          classifies them live on-device.
        </p>

        <GreenhouseScene height={560} manualControl full />

        <div className="scout-legend" aria-label="Map legend">
          <span><i className="rover" /> Rover</span>
          <span><i className="drone" /> Drone</span>
          <span><i className="amber" /> Flagged plant (in scene)</span>
          <span><i className="hit" /> Infected pin (simulated map)</span>
          <span><i /> Healthy / unscanned row cell</span>
          <Badge variant="outline">Screen-only simulation · telemetry simulated</Badge>
        </div>

        
        <div className="panel-glass" style={{ marginTop: 26, padding: 26 }}>
          <h3 style={{ marginBottom: 8 }}>From scout map to farmer decision</h3>
          <p style={{ color: "var(--muted)", lineHeight: 1.65, maxWidth: 760 }}>
            No physical drone or robot is connected. Diagnosis is real: captures above run
            the identical on-device model as Leaf Scan, feeding treatment guidance, weather
            outbreak-risk scoring and alerts — see AI Lab for measured performance.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <Button asChild><Link href="/scan">Try the leaf scan</Link></Button>
            <Button asChild variant="outline"><Link href="/reports">See scan reports</Link></Button>
            <Button asChild variant="outline"><Link href="/dashboard">Open dashboard</Link></Button>
          </div>
        </div>
      </div>
    </main>
  );
}
