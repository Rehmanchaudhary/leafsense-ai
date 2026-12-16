"use client";
import { getKbEntry, DOSAGE_NOTE_EN } from "@/lib/kb";

/* Treatment guidance for one diagnosed class, from the verified
 * knowledge base in src/lib/kb.js (Phase 3, worker B).
 *
 * Props: { label, compact? }
 *   label   — model class label; display form ("Tomato — Late blight")
 *             or raw PlantVillage form ("Tomato___Late_blight") both work.
 *   compact — shorter variant for report cards (top controls only).
 *
 * Honesty rules: unknown label -> plain "no guidance" note, never an
 * invented treatment. Chemical dosage is never shown (see kb.js);
 * the dosage note and expert line are always rendered for diseases.
 */
export default function TreatmentPanel({ label, compact = false }) {
  const entry = getKbEntry(label);

  const box = {
    marginTop: 14,
    padding: "14px 16px",
    border: "1px solid rgba(163,230,53,.25)",
    borderRadius: 14,
    background: "rgba(163,230,53,.05)",
    textAlign: "left",
  };
  const h = { fontSize: 14, margin: "12px 0 6px", color: "var(--lime, #a3e635)" };
  const list = { paddingLeft: 18, display: "grid", gap: 4, margin: 0, fontSize: 13.5, lineHeight: 1.6 };

  if (!entry) {
    return (
      <div style={box} role="note">
        <b>Treatment guidance unavailable for this label.</b>
        <p style={{ fontSize: 13.5, marginTop: 6 }}>
          No verified knowledge-base entry matches “{String(label || "unknown")}”, so no
          treatment is shown rather than an invented one. Please confirm with a local
          agriculture expert.
        </p>
      </div>
    );
  }

  const controls = compact ? entry.controls.slice(0, 2) : entry.controls;
  const prevention = compact ? entry.prevention.slice(0, 2) : entry.prevention;

  return (
    <section style={box} aria-label={`Treatment guidance for ${entry.label}`}>
      <b style={{ fontSize: 15 }}>
        {entry.healthy ? "Care guidance" : "Treatment guidance"} — {entry.label}
      </b>
      <p style={{ fontSize: 13, marginTop: 4, color: "var(--muted, #a7bfa4)" }}>
        From the verified treatment knowledge base
        {entry.pathogen ? <> · cause: {entry.pathogen}</> : null}. General information,
        not a prescription — confirm with a local agriculture expert before treatment.
      </p>

      <h4 style={h}>{entry.healthy ? "What this means" : "Symptoms to confirm"}</h4>
      <ul style={list}>{entry.symptoms.map((s) => <li key={s}>{s}</li>)}</ul>

      {!compact && (
        <>
          <h4 style={h}>Why it happens</h4>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>{entry.causes}</p>
        </>
      )}

      <h4 style={h}>{entry.healthy ? "Keep it healthy" : "What to do now (cultural / mechanical)"}</h4>
      <ul style={list}>{controls.map((s) => <li key={s}>{s}</li>)}</ul>

      <h4 style={h}>Prevention</h4>
      <ul style={list}>{prevention.map((s) => <li key={s}>{s}</li>)}</ul>

      <p style={{ fontSize: 13.5, lineHeight: 1.6, marginTop: 12 }}>
        <b>When to seek an expert:</b> {entry.expert}
      </p>
      {!entry.healthy && (
        <p style={{ fontSize: 13, lineHeight: 1.6, marginTop: 8, color: "var(--amber, #fbbf24)" }}>
          <b>No dosage invented — follow registered product label + local agriculture expert.</b>{" "}
          {DOSAGE_NOTE_EN}
        </p>
      )}
      <p style={{ fontSize: 13.5, lineHeight: 1.65, marginTop: 10 }}>
        <b>Roman Urdu:</b> {entry.summaryUr}
      </p>
      <p style={{ fontSize: 12.5, marginTop: 10, color: "var(--muted, #a7bfa4)" }}>
        Sources:{" "}
        {entry.sources.map((s, i) => (
          <span key={s.url}>
            {i > 0 ? " · " : ""}
            <a href={s.url} target="_blank" rel="noreferrer" style={{ color: "var(--lime, #a3e635)" }}>
              {s.name.split(" — ")[0]}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
