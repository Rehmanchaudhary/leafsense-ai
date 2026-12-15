"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), { ssr: false });

const CAMERA_KEYS = [
  { key: "1", label: "Rover camera", hint: "ground-level, between the rows" },
  { key: "2", label: "Drone aerial", hint: "banking scan tour from above" },
  { key: "3", label: "Top-down map", hint: "whole-greenhouse infection view" },
];

export default function ScoutPage() {
  return (
    <main className="page">
      <div className="wrap">
        <span className="eyebrow">🚁🤖 Drone + rover scouting · 3D simulation</span>
        <h1>Two scouts, one<br /><span className="grad-text">infection map.</span></h1>
        <p className="lede" style={{ maxWidth: 780 }}>
          A simulated drone flies an aerial scan tour over the greenhouse rows — banking through
          turns, sweeping its scanning cone across the canopy — while a ground rover patrols
          between the rows with its camera mast. Both scouts feed the <b>same</b> infection map:
          whichever one reaches a sick plant first flags it amber in the greenhouse, drops a
          pulsing marker on it, and pins it red on the live map. Drag the scene to orbit, and
          watch the drone&apos;s simulated battery: when it runs low it returns to its charging
          pad, recharges, and rejoins the tour.
        </p>

        <div className="scout-keys" aria-label="Camera controls">
          {CAMERA_KEYS.map((c) => (
            <span className="scout-key" key={c.key}>
              <span className="kbd" aria-hidden="true">{c.key}</span>
              <span><b>{c.label}</b> — {c.hint}</span>
            </span>
          ))}
          <span className="scout-key">🖱️ <span><b>Drag</b> to orbit · scroll to zoom</span></span>
        </div>

        <GreenhouseScene height={560} />

        <div className="scout-legend" aria-label="Map legend">
          <span><i className="rover" /> Rover</span>
          <span><i className="drone" /> Drone</span>
          <span><i className="amber" /> Flagged plant (in scene)</span>
          <span><i className="hit" /> Infected pin (live map)</span>
          <span><i /> Healthy / unscanned row cell</span>
          <Badge variant="outline">Screen-only simulation · telemetry simulated</Badge>
        </div>

        <div className="grid3" style={{ marginTop: 26 }}>
          <div className="panel">
            <h3>🚁 Aerial drone scan</h3>
            <p>The drone covers every row from above on a lawnmower tour. Its scanning cone and ground footprint show exactly which plants are being inspected, with live altitude, speed and battery telemetry — all simulated. Press <span className="kbd">2</span> to ride along.</p>
          </div>
          <div className="panel">
            <h3>🤖 Ground rover verification</h3>
            <p>The rover drives a serpentine route between rows for close-up checks the aerial view can miss. Aerial coverage plus ground detail is how real greenhouse scouting pairs the two. Press <span className="kbd">1</span> for its camera.</p>
          </div>
          <div className="panel">
            <h3>🗺️ One shared infection map</h3>
            <p>Drone and rover discoveries update a single map and a single flagged-plant count, turning scattered sightings into a treatment map instead of a guess. Press <span className="kbd">3</span> for the top-down view. In the full system both cameras feed the identical disease model as the phone scan.</p>
          </div>
        </div>

        <div className="panel-glass" style={{ marginTop: 26, padding: 26 }}>
          <h3 style={{ marginBottom: 8 }}>From scout map to farmer decision</h3>
          <p style={{ color: "var(--muted)", lineHeight: 1.65, maxWidth: 760 }}>
            This is a screen-only simulation of the dual-scouting concept; no physical drone or
            robot is connected, and the telemetry is simulated. The diagnosis side is real: the
            same on-device model behind the leaf scan (it correctly identified 2,143 of 2,247
            unseen test leaf images — 95.37% on held-out lab photos, field accuracy will be
            lower) powers treatment guidance, weather
            outbreak risk and the AI assistant.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
            <Button asChild><Link href="/scan">🔬 Try the leaf scan</Link></Button>
            <Button asChild variant="outline"><Link href="/reports">📊 See scan reports</Link></Button>
            <Button asChild variant="outline"><Link href="/dashboard">🧑‍🌾 Open dashboard</Link></Button>
          </div>
        </div>
      </div>
    </main>
  );
}
