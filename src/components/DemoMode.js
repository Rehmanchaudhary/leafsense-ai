"use client";
import { useEffect, useRef, useState } from "react";
import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DEMO_BANNER_TEXT } from "@/lib/demoData";

/* Demo Mode vs Live Data.
 * Default: Demo when the visitor has zero real scans (so a professor
 * opening the page signed-out sees a populated, labelled demo instead
 * of zeros), Live as soon as real scans exist. The visitor can switch
 * either way with the prominent toggle; demo records are a separate
 * view and never mix into real counts or automation. */
export function useDemoMode(hasRealScans) {
  const [mode, setMode] = useState("demo");
  const userChose = useRef(false);
  const choose = (m) => { userChose.current = true; setMode(m); };
  useEffect(() => {
    if (hasRealScans && !userChose.current) setMode("live");
  }, [hasRealScans]);
  return {
    mode,
    setMode: choose,
    demoActive: mode === "demo",
    showDemo: mode === "demo",
    setShowDemo: (v) => choose(v ? "demo" : "live"),
  };
}

export function DemoLiveToggle({ mode, onChange, hasRealScans, noun = "records" }) {
  return (
    <div className="demo-toggle-row">
      <div className="demo-toggle" role="group" aria-label={`Demo Mode or Live Data ${noun}`}>
        <button type="button" aria-pressed={mode === "demo"}
          className={mode === "demo" ? "active" : ""} onClick={() => onChange("demo")}>
          <FlaskConical size={15} aria-hidden="true" /> Demo Mode
        </button>
        <button type="button" aria-pressed={mode === "live"}
          className={mode === "live" ? "active" : ""} onClick={() => onChange("live")}>
          Live Data
        </button>
      </div>
      <span className="report-meta">
        {mode === "demo"
          ? `Showing labelled sample ${noun} for presentation — not real farmer data.`
          : hasRealScans
            ? `Showing your real ${noun}.`
            : `No real ${noun} yet — this is the honest empty state. Switch to Demo Mode to preview the populated view.`}
      </span>
    </div>
  );
}

export function DemoBanner({ noun = "records" }) {
  return (
    <div className="demo-banner" role="note">
      <FlaskConical size={18} aria-hidden="true" />
      <span>
        <b>{DEMO_BANNER_TEXT}.</b>{" "}
        These {noun} demonstrate the interface. Scan a real leaf and your own
        data replaces them under Live Data.
      </span>
      <Badge variant="warning">Demo data</Badge>
    </div>
  );
}
