"use client";
import TabVideo from "@/components/TabVideo";
import { useRef, useState } from "react";
import { runInference } from "@/lib/inference";
import { useAuth } from "@/components/AuthProvider";
import { queueScan } from "@/lib/scans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import TreatmentPanel from "@/components/TreatmentPanel";
import DiagnosisFeedback from "@/components/DiagnosisFeedback";
import { Leaf, Lock, Microscope } from "lucide-react";

/* Real client-side image checks (size, brightness, green coverage).
   These are photo-quality signals only — NOT a disease diagnosis. */
function analyseImage(img) {
  const canvas = document.createElement("canvas");
  const S = 160;
  canvas.width = S; canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, S, S);
  const { data } = ctx.getImageData(0, 0, S, S);
  let green = 0, bright = 0, yellowBrown = 0;
  const total = S * S;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    bright += (r + g + b) / 3;
    if (g > r + 12 && g > b + 12 && g > 60) green++;
    if (r > 110 && g > 80 && b < 90 && r >= g) yellowBrown++;
  }
  return {
    greenCoverage: Math.round((green / total) * 100),
    discolouredCoverage: Math.round((yellowBrown / total) * 100),
    brightness: Math.round(bright / total),
  };
}

/* Quality gate: below 15% green coverage the frame is mostly background,
   hands, soil or another object, so running the classifier would produce
   a confident-looking label for something that is not a leaf. Inference
   is blocked with retake guidance instead. Photos that pass this floor
   but are still imperfect (low coverage, harsh brightness) are analysed,
   with the retake advice shown alongside the result — the model's own
   low-confidence rejection is the second line of defence there. */
const MIN_GREEN_COVERAGE = 15;

const pct = (v) => `${Math.round(v * 100)}%`;

function ModelMeta({ metadata }) {
  if (!metadata) return null;
  const accuracy =
    metadata.testAccuracy != null
      ? `${(metadata.testAccuracy * 100).toFixed(2)}%`
      : null;
  return (
    <p style={{ fontSize: 13, marginTop: 16 }}>
      Model {metadata.modelVersion} · trained on {metadata.dataset}
      {accuracy && (
        <>
          {" "}· it correctly identified{" "}
          {metadata.testCorrect ? metadata.testCorrect.toLocaleString() : "10,439"} of{" "}
          {metadata.testImages ? metadata.testImages.toLocaleString() : "10,948"} test leaf
          images it had never seen during training ({accuracy} accuracy, on PlantVillage held-out test set (controlled backgrounds); field validation pending)
        </>
      )}
      . Confirm with an agriculture expert before treatment.
    </p>
  );
}

function TopCandidates({ top5, uncertain }) {
  return (
    <div style={{ marginTop: 16 }}>
      <p style={{ fontSize: 13.5 }}>
        {uncertain
          ? "Uncertain possibilities only — not a diagnosis:"
          : "Top candidates:"}
      </p>
      {top5.map((c) => (
        <div key={c.label}>
          <div className="kv"><span>{c.label}</span><b>{pct(c.confidence)}</b></div>
          <Progress
            value={Math.max(1, Math.round(c.confidence * 100))}
            tone={uncertain ? "warning" : "default"}
            aria-label={`${c.label} confidence`}
          />
        </div>
      ))}
    </div>
  );
}

/* Optional backend verification of the on-device result. Non-blocking
 * and explicit (a button, not automatic): the on-device result above
 * always stands on its own, online or offline. When the server model
 * answers, agreement/disagreement with the on-device top label is
 * shown honestly; when it cannot (offline, model not deployed yet),
 * that is stated plainly instead of implying a check happened. */
function ServerVerify({ verify, onVerify, onDeviceTop }) {
  return (
    <div style={{ marginTop: 20, borderTop: "1px solid rgba(163,230,53,.12)", paddingTop: 16 }}>
      {verify.phase === "idle" && (
        <>
          <Button variant="outline" size="sm" onClick={onVerify}>
            Verify with server model
          </Button>
          <p style={{ fontSize: 13, marginTop: 10 }}>
            Optional, needs a connection: sends this photo to the server,
            which runs the same model there and reports whether it agrees
            with the on-device result above.
          </p>
        </>
      )}
      {verify.phase === "loading" && (
        <>
          <Badge variant="secondary">Checking with server model…</Badge>
          <p style={{ fontSize: 13, marginTop: 10 }}>
            The on-device result above stands while this runs.
          </p>
        </>
      )}
      {verify.phase === "done" && verify.result && (
        <>
          <Badge variant={verify.result.top5[0].label === onDeviceTop.label ? "success" : "warning"}>
            {verify.result.top5[0].label === onDeviceTop.label
              ? "Server model agrees"
              : "Server model differs"}
          </Badge>
          <p style={{ fontSize: 13.5, marginTop: 10 }}>
            {verify.result.top5[0].label === onDeviceTop.label ? (
              <>
                Server model agrees: {verify.result.top5[0].label} (
                {pct(verify.result.top5[0].confidence)}), matching the
                on-device result ({pct(onDeviceTop.confidence)}).
              </>
            ) : (
              <>
                Server model&apos;s top match differs: {verify.result.top5[0].label} (
                {pct(verify.result.top5[0].confidence)}) vs on-device{" "}
                {onDeviceTop.label} ({pct(onDeviceTop.confidence)}). Small
                preprocessing differences can shift close calls — treat the
                photo as uncertain and consider a retake or expert check.
              </>
            )}{" "}
            Server model {verify.result.modelVersion}
            {verify.result.accepted
              ? "."
              : ` — below its ${pct(verify.result.threshold)} confidence threshold, so the server would not report this as a diagnosis either.`}
          </p>
        </>
      )}
      {(verify.phase === "unavailable" || verify.phase === "error") && (
        <>
          <Badge variant="warning">
            {verify.phase === "unavailable" ? "Server verification unavailable" : "Server verification failed"}
          </Badge>
          <p style={{ fontSize: 13.5, marginTop: 10 }}>
            {verify.message} The on-device result above stands as the
            result for this scan.
          </p>
          <Button variant="outline" size="sm" style={{ marginTop: 12 }} onClick={onVerify}>
            Try server verification again
          </Button>
        </>
      )}
    </div>
  );
}

export default function ScanPage() {
  const [preview, setPreview] = useState(null);
  const [meta, setMeta] = useState(null);
  const [stats, setStats] = useState(null);
  const [over, setOver] = useState(false);
  const [queued, setQueued] = useState(false);
  /* Cloud sync of the queued scan: idle | device-only | syncing | synced | failed.
   * "device-only" covers demo mode and signed-out — the scan is safely on
   * this device and syncs after sign-in; it is never claimed as saved
   * to an account before Supabase confirms it. */
  const [syncPhase, setSyncPhase] = useState("idle");
  const [syncMessage, setSyncMessage] = useState(null);
  const { configured, user, syncNow } = useAuth();
  /* phase: idle | blocked | loading | done | rejected | unavailable | error */
  const [phase, setPhase] = useState("idle");
  const [result, setResult] = useState(null); // { top5, metadata }
  const [errorMsg, setErrorMsg] = useState(null);
  /* Server verification: idle | loading | done | unavailable | error */
  const [verify, setVerify] = useState({ phase: "idle", result: null, message: null });
  const inputRef = useRef(null);
  const imgRef = useRef(null);
  const fileRef = useRef(null);
  const scanToken = useRef(0);

  const analyse = async (img, photoStats) => {
    const token = ++scanToken.current;
    setResult(null);
    setErrorMsg(null);
    setVerify({ phase: "idle", result: null, message: null });
    if (photoStats.greenCoverage < MIN_GREEN_COVERAGE) {
      setPhase("blocked");
      return;
    }
    setPhase("loading");
    try {
      const { top5, ood, metadata } = await runInference(img);
      if (scanToken.current !== token) return; // a newer photo superseded this one
      setResult({ top5, ood, metadata });
      setPhase(top5[0].confidence >= metadata.threshold && !ood?.uncertain ? "done" : "rejected");
    } catch (err) {
      if (scanToken.current !== token) return;
      setErrorMsg(err?.message || "Analysis failed on this device.");
      setPhase(err?.code === "MODEL_UNAVAILABLE" ? "unavailable" : "error");
    }
  };

  /* POST the original file to /api/diagnose. Any failure (offline,
   * 503 model_unavailable, network error) leaves the on-device
   * result standing, labelled as unverified by the server. */
  const verifyWithServer = async () => {
    const file = fileRef.current;
    if (!file) return;
    const token = scanToken.current;
    setVerify({ phase: "loading", result: null, message: null });
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch("/api/diagnose", { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (scanToken.current !== token) return; // a newer photo superseded this one
      if (!res.ok || !body || !Array.isArray(body.top5) || body.top5.length === 0) {
        setVerify({
          phase: res.status === 503 ? "unavailable" : "error",
          result: null,
          message:
            body?.message ||
            "The server model could not verify this photo right now.",
        });
        return;
      }
      setVerify({ phase: "done", result: body, message: null });
    } catch {
      if (scanToken.current !== token) return;
      setVerify({
        phase: "unavailable",
        result: null,
        message: "No connection to the server, so this scan was not verified there.",
      });
    }
  };

  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    fileRef.current = file;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setPreview(url);
      setMeta({ name: file.name, sizeKB: Math.round(file.size / 1024), w: img.naturalWidth, h: img.naturalHeight });
      const photoStats = analyseImage(img);
      setStats(photoStats);
      setQueued(false);
      setSyncPhase("idle");
      setSyncMessage(null);
      analyse(img, photoStats);
    };
    img.src = url;
  };

  /* Queue on this device first (offline-safe), then — only when
   * Supabase is connected and a farmer is signed in — sync to their
   * PostgreSQL history. The button/helper text reports the true state:
   * queued on device, syncing, synced (server-confirmed), or failed
   * with the scan still queued for the next reconnect/sign-in. */
  const queueOffline = async () => {
    /* Retry after a failed sync re-syncs the already-queued scan;
     * it must not queue a second copy of the same photo. */
    if (queued && syncPhase === "failed" && configured && user) {
      setSyncPhase("syncing");
      setSyncMessage("Syncing to your account…");
      const retry = await syncNow();
      if (retry.ok) {
        setSyncPhase("synced");
        setSyncMessage("Synced to your account history (PostgreSQL).");
      } else {
        setSyncPhase("failed");
        setSyncMessage(
          `Still not synced (${retry.error || "connection problem"}). The scan stays queued on this device.`
        );
      }
      return;
    }
    const accepted = phase === "done" && result;
    queueScan({
      name: meta.name,
      at: new Date().toISOString(),
      greenCoverage: stats.greenCoverage,
      discolouredCoverage: stats.discolouredCoverage,
      brightness: stats.brightness,
      status: "queued-offline",
      diagnosis: accepted
        ? { label: result.top5[0].label, confidence: result.top5[0].confidence }
        : null,
      outcome: phase,
      modelVersion: result?.metadata?.modelVersion ?? null,
      ownerUserId: user?.id || null,
    });
    setQueued(true);
    if (!configured || !user) {
      setSyncPhase("device-only");
      setSyncMessage(
        configured
          ? "Saved on this device. Sign in and it will sync to your account history."
          : "Saved on this device. Sign in to sync it to your account history."
      );
      return;
    }
    setSyncPhase("syncing");
    setSyncMessage("Syncing to your account…");
    const syncResult = await syncNow();
    if (syncResult.ok) {
      setSyncPhase("synced");
      setSyncMessage("Synced to your account history (PostgreSQL).");
    } else {
      setSyncPhase("failed");
      setSyncMessage(
        `Not synced yet (${syncResult.error || "connection problem"}). The scan stays queued on this device and syncs on reconnect or next sign-in.`
      );
    }
  };

  const quality = stats
    ? stats.greenCoverage >= 35 && stats.brightness > 55 && stats.brightness < 225
      ? { label: "Good photo for analysis", cls: "lime" }
      : { label: "Retake advised: fill the frame with one leaf, avoid harsh light", cls: "amber" }
    : null;

  const top = result?.top5?.[0];

  return (
    <main className="page">
      <TabVideo src="/video/scan-howto.mp4" poster="/video/scan-howto-poster.jpg" title="Watch: how to scan a leaf (20 seconds)" />
      <div className="wrap">
        <span className="eyebrow"><Microscope size={14} aria-hidden="true" /> Leaf scan</span>
        <h1>Photograph one leaf.<br />Get a field-ready answer.</h1>
        <p className="lede" style={{ marginBottom: 36 }}>
          Upload a clear photo of a single leaf. Photo-quality checks and the
          disease model both run on your device — on-device inference works
          offline once the model is cached; weather and history sync need
          connectivity. If the model is not confident, it will ask for
          a retake instead of guessing.
        </p>

        <div className="grid2">
          <div>
            <div
              className={`drop ${over ? "over" : ""}`}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); handleFile(e.dataTransfer.files[0]); }}
              role="button" tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
            >
              <div style={{ marginBottom: 12, color: "var(--lime)" }}><Leaf size={44} aria-hidden="true" /></div>
              <strong>Drop a leaf photo here, or tap to choose</strong>
              <p style={{ color: "var(--muted)", marginTop: 8, fontSize: 14 }}>
                One leaf, filling the frame, plain background if possible. JPG or PNG.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 12, fontSize: 13, lineHeight: 1.6 }}>
                <Lock size={13} aria-hidden="true" /> <b>Photo privacy:</b> your photo is processed
                on this device and is not uploaded. It leaves the device only if you explicitly
                tap &ldquo;Verify with server model&rdquo;. Saving a scan syncs the diagnosis record
                to your account — never the photo itself.
              </p>
              <input ref={inputRef} type="file" accept="image/*" hidden
                onChange={(e) => handleFile(e.target.files[0])} />
            </div>
            {preview && (
              <div style={{ marginTop: 18 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="preview" src={preview} alt="Uploaded leaf preview" />
                <div className="kv"><span>File</span><b>{meta.name}</b></div>
                <div className="kv"><span>Resolution</span><b>{meta.w} × {meta.h} px</b></div>
                <div className="kv"><span>Size</span><b>{meta.sizeKB} KB</b></div>
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card>
              <CardContent>
              {phase === "idle" && (
                <>
                  <Badge variant="success">On-device vision model</Badge>
                  <h3 style={{ marginTop: 14 }}>Diagnosis runs on your device</h3>
                  <p>
                    Upload a leaf photo and the trained model analyses it here in
                    your browser, showing the most likely disease with its
                    confidence and the other top candidates. Low-confidence
                    photos are rejected with retake guidance instead of a guess.
                  </p>
                </>
              )}

              {phase === "blocked" && stats && (
                <>
                  <Badge variant="warning">Photo rejected · retake needed</Badge>
                  <h3 style={{ marginTop: 14 }}>This does not look like a leaf photo</h3>
                  <p>
                    No leaf was identified in this picture: only {stats.greenCoverage}%
                    of it looks like green leaf (minimum {MIN_GREEN_COVERAGE}%).
                    If this is a door, wall, person or another object, LeafSense
                    cannot diagnose it — it only analyses plant leaves. Please
                    upload a clear photo of one leaf filling the frame, ideally
                    on a plain background.
                  </p>
                </>
              )}

              {phase === "loading" && (
                <>
                  <Badge variant="success">Analysing on-device…</Badge>
                  <h3 style={{ marginTop: 14 }}>Running the disease model</h3>
                  <p>
                    The first scan downloads the model once; after that it is
                    cached on this device and on-device inference works offline (weather/history sync still need connectivity).
                  </p>
                </>
              )}

              {phase === "done" && top && (
                <>
                  <Badge variant="success">Diagnosis · on-device</Badge>
                  <h3 style={{ marginTop: 14, fontSize: 24 }}>{top.label}</h3>
                  <div className="kv"><span>Model confidence</span><b>{pct(top.confidence)}</b></div>
                  <Progress value={Math.round(top.confidence * 100)} aria-label="Model confidence" />
                  {stats && (
                    <div className="kv" style={{ marginTop: 12 }}>
                      <span>Experimental severity signal (yellow / brown discolouration)</span>
                      <b>{stats.discolouredCoverage}%</b>
                    </div>
                  )}
                  <p style={{ fontSize: 13 }}>
                    Experimental discolouration signal, not a clinical grade — an image
                    measurement only.
                  </p>
                  <TopCandidates top5={result.top5} />
                  <DiagnosisFeedback
                    feedbackId={`scan-${meta?.name || "leaf"}-${top.label}`}
                    label={top.label}
                  />
                  <ModelMeta metadata={result.metadata} />
                  <TreatmentPanel label={top.label} />
                </>
              )}

              {phase === "rejected" && top && (
                <>
                  <Badge variant="warning">Not confident enough</Badge>
                  <h3 style={{ marginTop: 14 }}>No reliable diagnosis from this photo</h3>
                  <p>
                    The model&apos;s best match reached {pct(top.confidence)}
                    {result.ood?.uncertain
                      ? `, but the prediction was spread across similar classes (entropy ${result.ood.entropy.toFixed(2)}, top-1/top-2 margin ${pct(result.ood.margin)}) — an out-of-distribution guardrail — so no diagnosis is given`
                      : `, below the ${pct(result.metadata.threshold)} confidence needed to report a diagnosis, so none is given`}.
                    Retake with one
                    leaf filling the frame in even daylight, including both
                    healthy and affected areas, and try again.
                  </p>
                  <TopCandidates top5={result.top5} uncertain />
                  <ModelMeta metadata={result.metadata} />
                </>
              )}

              {(phase === "unavailable" || phase === "error") && (
                <>
                  <Badge variant="warning">
                    {phase === "unavailable" ? "Model unavailable" : "Analysis failed"}
                  </Badge>
                  <h3 style={{ marginTop: 14 }}>No diagnosis generated</h3>
                  <p>{errorMsg}</p>
                  <p style={{ marginTop: 8 }}>
                    Your photo-quality checks below are still valid. Nothing
                    was guessed in place of a real result.
                  </p>
                  <Button
                    size="sm"
                    style={{ marginTop: 16 }}
                    onClick={() => imgRef.current && stats && analyse(imgRef.current, stats)}
                  >
                    Try analysis again
                  </Button>
                </>
              )}

              {(phase === "done" || phase === "rejected") && top && (
                <ServerVerify verify={verify} onVerify={verifyWithServer} onDeviceTop={top} />
              )}
              </CardContent>
            </Card>

            {stats && (
              <Card>
              <CardContent>
                <Badge variant={quality.cls === "lime" ? "success" : "warning"}>{quality.label}</Badge>
                <h3 style={{ marginTop: 14 }}>On-device photo checks</h3>
                <p style={{ fontSize: 13.5 }}>Real measurements from your photo — quality signals only, not a diagnosis.</p>
                <div style={{ marginTop: 16 }}>
                  <div className="kv"><span>Green leaf coverage</span><b>{stats.greenCoverage}%</b></div>
                  <Progress value={stats.greenCoverage} aria-label="Green leaf coverage" />
                  <div className="kv" style={{ marginTop: 12 }}><span>Yellow / brown discolouration</span><b>{stats.discolouredCoverage}%</b></div>
                  <Progress value={stats.discolouredCoverage} tone="warning" aria-label="Yellow brown discolouration" />
                  <div className="kv" style={{ marginTop: 12 }}><span>Average brightness</span><b>{stats.brightness} / 255</b></div>
                </div>
                <Button
                  style={{ marginTop: 20 }}
                  onClick={queueOffline}
                  disabled={queued && syncPhase !== "failed"}
                >
                  {syncPhase === "synced"
                    ? "✓ Synced to your account"
                    : syncPhase === "syncing"
                      ? "Syncing to your account…"
                      : syncPhase === "failed"
                        ? "↻ Retry sync (scan queued on device)"
                        : queued
                          ? "✓ Queued on this device"
                          : configured && user
                            ? "Save scan to my account"
                            : "Queue scan for offline sync"}
                </Button>
                <p style={{ fontSize: 13, marginTop: 10 }} aria-live="polite">
                  {syncMessage ||
                    (configured
                      ? user
                        ? "Saving queues the scan on this device first, then syncs it to your PostgreSQL account history. Offline scans sync on reconnect."
                        : "Queued scans appear in the dashboard and sync to your account history after you sign in."
                      : "Queued scans appear in the dashboard and sync after sign-in.")}
                </p>
              </CardContent>
              </Card>
            )}

            <Card>
              <CardContent>
              <h3>How to get a reliable scan</h3>
              <ul style={{ paddingLeft: 18, display: "grid", gap: 6 }}>
                <li>One leaf, close up, filling most of the frame.</li>
                <li>Daylight without harsh shadows; avoid flash glare.</li>
                <li>Include both healthy and affected parts of the leaf.</li>
                <li>If confidence is low, the system will ask for a retake — that is by design.</li>
              </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
