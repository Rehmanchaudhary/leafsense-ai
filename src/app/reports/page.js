"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TreatmentPanel from "@/components/TreatmentPanel";
import { useAuth } from "@/components/AuthProvider";
import { useScanHistory } from "@/lib/useScanHistory";

/* Scan reports.
 *
 * Data honesty rules:
 *  - Real reports come from the farmer's real scan history: this
 *    device's queue (localStorage "scanQueue", written by /scan)
 *    merged/deduped with their PostgreSQL account history when
 *    Supabase is connected and they are signed in. Demo mode or
 *    signed out = device queue only, labelled as such. A scan with
 *    no accepted diagnosis is shown as needing review — never given
 *    an invented diagnosis, confidence, severity or dosage.
 *  - When no real scans exist yet, clearly-labelled SAMPLE reports
 *    demonstrate the layout. Sample data is badged on the header,
 *    every card and the chart, and is never presented as farmer data.
 *  - Treatment guidance comes from the verified knowledge base
 *    (src/lib/kb.js via TreatmentPanel) for accepted diagnoses only;
 *    chemical dosage is never shown or guessed. */

const SAMPLE_REPORTS = [
  { id: "sample-1", sample: true, name: "tomato-leaf-row4.jpg", at: "2026-12-12T09:14:00", crop: "Tomato", label: "Tomato___Late_blight", confidence: 0.94, severity: "high", status: "sample", modelVersion: "sample" },
  { id: "sample-2", sample: true, name: "potato-leaf-north.jpg", at: "2026-12-11T16:40:00", crop: "Potato", label: "Potato___Early_blight", confidence: 0.88, severity: "moderate", status: "sample", modelVersion: "sample" },
  { id: "sample-3", sample: true, name: "tomato-healthy-check.jpg", at: "2026-12-11T11:05:00", crop: "Tomato", label: "Tomato___healthy", confidence: 0.97, severity: "low", status: "sample", modelVersion: "sample" },
  { id: "sample-4", sample: true, name: "pepper-leaf-closeup.jpg", at: "2026-12-10T14:22:00", crop: "Pepper", label: "Pepper,_bell___Bacterial_spot", confidence: 0.76, severity: "moderate", status: "sample", modelVersion: "sample" },
  { id: "sample-5", sample: true, name: "blurry-leaf-retake.jpg", at: "2026-12-10T08:31:00", crop: "—", label: null, confidence: null, severity: null, status: "sample · needs retake", modelVersion: "sample" },
  { id: "sample-6", sample: true, name: "tomato-leaf-row9.jpg", at: "2026-12-09T17:48:00", crop: "Tomato", label: "Tomato___Late_blight", confidence: 0.91, severity: "high", status: "sample", modelVersion: "sample" },
];

function prettyLabel(label) {
  if (!label) return null;
  const [crop, disease] = label.split("___");
  const clean = (s) => (s || "").replace(/_/g, " ").replace(/,/g, "").trim();
  return disease ? `${clean(crop)} — ${clean(disease)}` : clean(label);
}
function cropOf(label) {
  if (!label) return "—";
  return label.split("___")[0].replace(/_/g, " ").replace(/,/g, "").trim() || "—";
}
function isHealthy(label) {
  return !!label && /healthy/i.test(label);
}
function severitySignal(report) {
  if (report.sample && report.severity) {
    const map = {
      low: ["sev-low", "Low severity (sample)"],
      moderate: ["sev-moderate", "Moderate severity (sample)"],
      high: ["sev-high", "High severity (sample)"],
    };
    return map[report.severity] || ["sev-unknown", "Severity not recorded"];
  }
  if (isHealthy(report.label)) return ["sev-low", "No disease detected"];
  if (typeof report.discolouredCoverage === "number") {
    const pct = report.discolouredCoverage;
    const cls = pct < 10 ? "sev-low" : pct < 30 ? "sev-moderate" : "sev-high";
    return [cls, `Discolouration signal ${pct}% (not a clinical grade)`];
  }
  return ["sev-unknown", "Severity signal not recorded for this scan"];
}

function normaliseScans(scans) {
  return scans.map((q, i) => ({
    id: q.clientId || q.cloudId || `device-${i}-${q.at || ""}`,
    sample: false,
    name: q.name || "Leaf scan",
    at: q.at || null,
    crop: cropOf(q.diagnosis?.label),
    label: q.diagnosis?.label || null,
    confidence: typeof q.diagnosis?.confidence === "number" ? q.diagnosis.confidence : null,
    severity: null,
    discolouredCoverage:
      typeof q.discolouredCoverage === "number" ? q.discolouredCoverage : null,
    status:
      q.syncStatus === "synced"
        ? "synced to account"
        : q.syncStatus === "failed"
          ? "sync failed — queued on device"
          : q.status || "queued-offline",
    outcome: q.outcome || null,
    greenCoverage: typeof q.greenCoverage === "number" ? q.greenCoverage : null,
    modelVersion: q.modelVersion || null,
    source: q.source || "device",
  }));
}

export default function ReportsPage() {
  const { configured, user } = useAuth();
  const { scans, ready, cloudState, cloudError, source } = useScanHistory();
  const [filter, setFilter] = useState("all");

  const usingSample = ready && scans.length === 0;
  const reports = !ready
    ? null // loading from device/account
    : usingSample
      ? SAMPLE_REPORTS
      : normaliseScans(scans);
  const sourceLabel =
    source === "cloud-and-device"
      ? "Account history (PostgreSQL) + this device, deduped"
      : source === "device-cloud-failed"
        ? "On-device scan queue (cloud history could not load)"
        : source === "device-signed-out"
          ? "On-device scan queue (signed out)"
          : "On-device scan queue (demo mode)";

  const stats = useMemo(() => {
    const list = reports || [];
    const accepted = list.filter((r) => r.label && r.confidence != null);
    const avgConf = accepted.length
      ? Math.round((accepted.reduce((s, r) => s + r.confidence, 0) / accepted.length) * 100)
      : null;
    const counts = {};
    accepted.forEach((r) => { counts[r.label] = (counts[r.label] || 0) + 1; });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return {
      total: list.length,
      accepted: accepted.length,
      needsReview: list.length - accepted.length,
      avgConf,
      topLabel: top ? prettyLabel(top[0]) : "—",
      topCount: top ? top[1] : 0,
      chart: Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([label, count]) => ({ label: prettyLabel(label), count, healthy: isHealthy(label) })),
      noDiagnosis: list.length - accepted.length,
    };
  }, [reports]);

  const visible = useMemo(() => {
    const list = reports || [];
    if (filter === "accepted") return list.filter((r) => r.label && r.confidence != null);
    if (filter === "review") return list.filter((r) => !(r.label && r.confidence != null));
    return list;
  }, [reports, filter]);

  const maxChart = Math.max(1, ...stats.chart.map((c) => c.count), stats.noDiagnosis);

  return (
    <main className="page">
      <div className="wrap">
        <div className="report-head">
          <div>
            <span className="eyebrow">🧾 Scan reports</span>
            <h1 style={{ marginBottom: 10 }}>Crop health reports.</h1>
            <p className="lede">
              Every leaf scan becomes a report: diagnosis, model confidence, severity signal and
              treatment guidance from the verified knowledge base (chemical dosage is never
              invented — it follows the local product label and expert advice).
            </p>
          </div>
          <div className="report-actions">
            <Button variant="outline" onClick={() => window.print()}>🖨️ Print / save PDF</Button>
            <Button asChild><Link href="/scan">New leaf scan</Link></Button>
          </div>
        </div>

        <Card>
          <CardContent>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              {reports === null ? (
                <Badge variant="outline">Loading reports from this device…</Badge>
              ) : usingSample ? (
                <>
                  <Badge variant="warning">Sample demo data</Badge>
                  <span className="report-meta">
                    No scans in {user ? "your account or on this device" : "this device's queue"} yet, so these clearly-labelled sample reports
                    show the layout. They are <b>not</b> real farmer data.{" "}
                    <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>Scan a leaf</Link>{" "}
                    and queue it — your real report replaces the samples here.
                  </span>
                </>
              ) : (
                <>
                  <Badge variant="success">
                    {source === "cloud-and-device" ? "Real scans · account + device" : "Real scans from this device"}
                  </Badge>
                  <span className="report-meta">
                    {stats.total} scan{stats.total === 1 ? "" : "s"} from {sourceLabel.toLowerCase()}.
                    Scans without an accepted diagnosis are marked “needs review” —
                    nothing is guessed.
                    {cloudState === "failed"
                      ? ` Cloud history could not load (${cloudError}); showing device scans only.`
                      : ""}
                    {!configured
                      ? " Demo mode — connect Supabase to enable accounts and cloud history."
                      : !user
                        ? " Sign in to include your account history."
                        : ""}
                  </span>
                </>
              )}
            </div>
            <div className="kv" style={{ marginTop: 8 }}>
              <span>Report generated</span>
              <b>{new Date().toLocaleString()}</b>
            </div>
            <div className="kv">
              <span>Data source</span>
              <b>{usingSample ? "Sample / demo reports (labelled)" : sourceLabel}</b>
            </div>
          </CardContent>
        </Card>

        <div className="stats" style={{ marginTop: 18 }}>
          <div className="stat">
            <div className="num">{stats.total}</div>
            <div className="lbl">Total reports{usingSample ? " (sample)" : source === "cloud-and-device" ? " in your history" : " on this device"}</div>
          </div>
          <div className="stat">
            <div className="num">{stats.accepted}</div>
            <div className="lbl">Accepted diagnoses</div>
          </div>
          <div className="stat">
            <div className="num">{stats.avgConf != null ? `${stats.avgConf}%` : "—"}</div>
            <div className="lbl">Average model confidence (accepted only)</div>
          </div>
          <div className="stat">
            <div className="num">{stats.needsReview}</div>
            <div className="lbl">Needs review / retake — never guessed</div>
          </div>
        </div>

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardHeader>
              <CardTitle>Outbreak signal — detections by diagnosis</CardTitle>
              <CardDescription>
                {usingSample
                  ? "Sample counts only, to show the chart. Real counts come from your real scan history."
                  : `Counts from ${sourceLabel.toLowerCase()}. Regional outbreak mapping is a later phase.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stats.chart.length === 0 && stats.noDiagnosis === 0 ? (
                <p>No detections to chart yet.</p>
              ) : (
                <div className="chart-bars" role="img" aria-label={`Detections by diagnosis${usingSample ? " (sample data)" : ""}`}>
                  {stats.chart.map((c) => (
                    <div className="chart-col" key={c.label}>
                      <span className="val">{c.count}</span>
                      <i
                        className={`bar${c.healthy ? "" : c.count >= 2 ? " bad" : " warn"}`}
                        style={{ height: `${Math.max(12, (c.count / maxChart) * 72)}%` }}
                      />
                      <span className="lbl">{c.label}</span>
                    </div>
                  ))}
                  {stats.noDiagnosis > 0 && (
                    <div className="chart-col">
                      <span className="val">{stats.noDiagnosis}</span>
                      <i className="bar warn" style={{ height: `${Math.max(12, (stats.noDiagnosis / maxChart) * 72)}%` }} />
                      <span className="lbl">No accepted diagnosis</span>
                    </div>
                  )}
                </div>
              )}
              <p className="report-meta" style={{ marginTop: 12 }}>
                Most frequent: <b style={{ color: "var(--text)" }}>{stats.topLabel}</b>
                {stats.topCount ? ` (${stats.topCount}×)` : ""}. Repeated detections of the same
                disease are the earliest outbreak warning.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>How to read a report</CardTitle>
              <CardDescription>Honest signals, in order of trust.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="kv"><span>🟢 Diagnosis + confidence</span><b>On-device model output</b></div>
              <div className="kv"><span>🟡 Low confidence</span><b>Rejected — retake or expert review</b></div>
              <div className="kv"><span>🔴 Severity</span><b>Signal only until severity model lands</b></div>
              <div className="kv"><span>💊 Treatment guidance</span><b>Verified knowledge base, per diagnosis</b></div>
              <p style={{ marginTop: 12 }}>
                Dosage is never invented. Reports show symptoms, cultural/mechanical controls
                and prevention from the knowledge base; any chemical rate must come from the
                locally registered product label and a local agriculture expert.
              </p>
            </CardContent>
          </Card>
        </div>

        <div style={{ marginTop: 26 }}>
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList>
              <TabsTrigger value="all">All reports ({stats.total})</TabsTrigger>
              <TabsTrigger value="accepted">Accepted ({stats.accepted})</TabsTrigger>
              <TabsTrigger value="review">Needs review ({stats.needsReview})</TabsTrigger>
            </TabsList>
            <TabsContent value={filter}>
              {visible.length === 0 ? (
                <Card><CardContent><p>No reports in this group yet.</p></CardContent></Card>
              ) : (
                <div className="report-grid" style={{ marginTop: 0 }}>
                  {visible.map((r) => {
                    const [sevClass, sevText] = severitySignal(r);
                    const confPct = r.confidence != null ? Math.round(r.confidence * 100) : null;
                    return (
                      <Card key={r.id}>
                        <CardContent>
                          <div className="report-card-head">
                            <div>
                              <div className="report-meta">
                                {r.name} · {r.at ? new Date(r.at).toLocaleString() : "date not recorded"}
                              </div>
                              <div className="report-diagnosis">
                                {r.label ? prettyLabel(r.label) : "No accepted diagnosis"}
                              </div>
                              <div className="report-meta">
                                Crop: {r.crop}
                                {r.greenCoverage != null ? ` · ${r.greenCoverage}% green coverage` : ""}
                                {r.modelVersion ? ` · model ${r.modelVersion}` : ""}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {r.sample && <Badge variant="warning">Sample</Badge>}
                              {r.label
                                ? <Badge variant={isHealthy(r.label) ? "success" : "destructive"}>{isHealthy(r.label) ? "Healthy" : "Disease detected"}</Badge>
                                : <Badge variant="warning">Needs review</Badge>}
                            </div>
                          </div>

                          {confPct != null ? (
                            <div style={{ marginTop: 14 }}>
                              <div className="kv" style={{ borderBottom: "none", padding: "0 0 6px" }}>
                                <span>Model confidence{r.sample ? " (sample)" : ""}</span>
                                <b>{confPct}%</b>
                              </div>
                              <Progress value={confPct} tone={confPct < 60 ? "warning" : "default"} />
                            </div>
                          ) : (
                            <p style={{ marginTop: 14 }}>
                              The model did not accept a diagnosis for this photo (low confidence or
                              poor photo quality). Retake with one leaf filling the frame, or send it
                              for expert verification — the system never guesses.
                            </p>
                          )}

                          <div className="kv" style={{ marginTop: 8 }}>
                            <span>Severity signal</span>
                            <span className="severity"><i className={sevClass} />{sevText}</span>
                          </div>
                          <div className="kv">
                            <span>Status</span>
                            <b>{r.sample ? "Sample demo report" : r.status}</b>
                          </div>

                          {r.label ? (
                            <TreatmentPanel label={r.label} compact />
                          ) : (
                            <div className="treatment-box">
                              <b>No treatment guidance without a diagnosis.</b>{" "}
                              This scan needs a retake or expert review first — guidance is
                              only shown for an accepted diagnosis, and chemical dosage is
                              never invented.
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Report register{usingSample ? " (sample data)" : ""}</CardTitle>
            <CardDescription>Compact table of every report — print-friendly summary for records.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="report-table-wrap">
              <table className="report-table">
                <thead>
                  <tr>
                    <th>Scan</th><th>Date</th><th>Diagnosis</th><th>Confidence</th><th>Severity</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(reports || []).map((r) => {
                    const [, sevText] = severitySignal(r);
                    return (
                      <tr key={r.id}>
                        <td>{r.name}{r.sample ? " (sample)" : ""}</td>
                        <td>{r.at ? new Date(r.at).toLocaleDateString() : "—"}</td>
                        <td>{r.label ? prettyLabel(r.label) : "No accepted diagnosis"}</td>
                        <td>{r.confidence != null ? `${Math.round(r.confidence * 100)}%` : "—"}</td>
                        <td>{sevText}</td>
                        <td>{r.sample ? "Sample" : r.status}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="report-meta" style={{ marginTop: 12 }}>
              {usingSample
                ? "All rows above are sample/demo data shown only to demonstrate the report design."
                : `Rows above are your real scans (${sourceLabel.toLowerCase()}). Expert verification is a later phase.`}{" "}
              <Link href="/dashboard" style={{ color: "var(--lime)", fontWeight: 700 }}>Open dashboard →</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
