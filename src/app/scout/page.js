"use client";
import dynamic from "next/dynamic";
import Link from "next/link";

const GreenhouseScene = dynamic(() => import("@/components/GreenhouseScene"), { ssr: false });

export default function ScoutPage() {
  return (
    <main className="page">
      <div className="wrap">
        <span className="eyebrow">🚁🤖 Drone + rover scouting · 3D simulation</span>
        <h1>Two scouts, one<br />infection map.</h1>
        <p className="lede" style={{ marginBottom: 36 }}>
          A simulated drone flies an aerial scan tour over the greenhouse rows — banking through
          turns, sweeping its scanning cone across the canopy — while a ground rover patrols
          between the rows with its camera mast. Both scouts feed the <b>same</b> infection map:
          whichever one reaches a sick plant first flags it amber in the greenhouse, drops a
          pulsing marker on it, and pins it red on the live map. Switch cameras with the buttons
          or keys <b>1</b> (rover), <b>2</b> (drone aerial) and <b>3</b> (top-down map), and drag
          the scene to orbit. Watch the drone&apos;s simulated battery: when it runs low it returns
          to its charging pad, recharges, and rejoins the tour.
        </p>
        <GreenhouseScene height={560} />
        <div className="grid3" style={{ marginTop: 22 }}>
          <div className="panel">
            <h3>🚁 Aerial drone scan</h3>
            <p>The drone covers every row from above on a lawnmower tour. Its scanning cone and ground footprint show exactly which plants are being inspected, with live altitude, speed and battery telemetry — all simulated.</p>
          </div>
          <div className="panel">
            <h3>🤖 Ground rover verification</h3>
            <p>The rover drives a serpentine route between rows for close-up checks the aerial view can miss. Aerial coverage plus ground detail is how real greenhouse scouting pairs the two.</p>
          </div>
          <div className="panel">
            <h3>🗺️ One shared infection map</h3>
            <p>Drone and rover discoveries update a single map and a single flagged-plant count, turning scattered sightings into a treatment map instead of a guess. In the full system both cameras feed the identical disease model as the phone scan.</p>
          </div>
        </div>
        <p style={{ color: "var(--muted)", marginTop: 22, fontSize: 14 }}>
          This is a screen-only simulation of the dual-scouting concept; no physical drone or robot
          is connected, and the telemetry is simulated.{" "}
          <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>Try the leaf scan →</Link>{" "}
          <Link href="/reports" style={{ color: "var(--lime)", fontWeight: 700 }}>See scan reports →</Link>
        </p>
      </div>
    </main>
  );
}
