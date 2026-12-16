"use client";
import { useEffect, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";

/* "Was this diagnosis correct?" feedback loop.
 *
 * Stored on this device only (localStorage "diagnosisFeedback"),
 * keyed by scan id / label+date — labelled honestly as such. This
 * previews the planned expert-verification queue: farmer verdicts
 * are exactly the signal an expert review workflow would collect.
 * Nothing is uploaded from this control. */
const KEY = "diagnosisFeedback";

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

export default function DiagnosisFeedback({ feedbackId, label }) {
  const [verdict, setVerdict] = useState(null);

  useEffect(() => {
    setVerdict(readAll()[feedbackId]?.verdict || null);
  }, [feedbackId]);

  const record = (v) => {
    const all = readAll();
    all[feedbackId] = { verdict: v, label: label || null, at: new Date().toISOString() };
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch {
      /* storage unavailable — verdict still shown for this session */
    }
    setVerdict(v);
  };

  return (
    <div className="diagnosis-feedback">
      {verdict ? (
        <p aria-live="polite">
          {verdict === "yes"
            ? "Thanks — recorded as correct on this device."
            : "Thanks — recorded as incorrect on this device. Cases like this are what the planned expert-verification queue will review."}{" "}
          <button type="button" className="linklike" onClick={() => setVerdict(null)}>
            Change
          </button>
        </p>
      ) : (
        <>
          <span>Was this diagnosis correct?</span>
          <Button size="sm" variant="outline" onClick={() => record("yes")}>
            <ThumbsUp size={14} aria-hidden="true" /> Yes
          </Button>
          <Button size="sm" variant="outline" onClick={() => record("no")}>
            <ThumbsDown size={14} aria-hidden="true" /> No
          </Button>
          <small>Saved on this device only — previews expert verification.</small>
        </>
      )}
    </div>
  );
}
