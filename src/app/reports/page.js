"use client";
import { useMemo, useState } from "react";
import { Download, Printer, ScanSearch } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TreatmentPanel from "@/components/TreatmentPanel";
import { useAuth } from "@/components/AuthProvider";
import { useScanHistory } from "@/lib/useScanHistory";
import { getDemoScans, DEMO_RISK_TREND } from "@/lib/demoData";
import { DemoBanner, DemoLiveToggle, useDemoMode } from "@/components/DemoMode";
import DiagnosisFeedback from "@/components/DiagnosisFeedback";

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
  const suffix = report.sample ? " (sample)" : "";
  if (isHealthy(report.label)) return ["sev-low", "No disease detected"];
  if (typeof report.discolouredCoverage === "number") {
    const pct = report.discolouredCoverage;
    const cls = pct < 10 ? "sev-low" : pct < 30 ? "sev-moderate" : "sev-high";
    return [cls, `Experimental discolouration severity signal ${pct}%${suffix} — not a clinical grade`];
  }
  return ["sev-unknown", "Experimental severity signal not recorded for this scan"];
}

function normaliseScans(scans) {
  return scans.map((q, i) => ({
    id: q.clientId || q.cloudId || `device-${i}-${q.at || ""}`,
    sample: !!q.sample,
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
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [expertQueue, setExpertQueue] = useState(() => {
    try { return typeof window === "undefined" ? [] : JSON.parse(localStorage.getItem("expertReviewQueue") || "[]"); } catch { return []; }
  });
  const sendToExpert = (r) => {
    const entry = { id: r.id, name: r.name, label: r.label, at: r.at, status: "Pending", queuedAt: new Date().toISOString(), sample: !!r.sample };
    setExpertQueue((q) => {
      const next = q.some((x) => x.id === r.id) ? q : [entry, ...q];
      try { localStorage.setItem("expertReviewQueue", JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const { demoActive: usingSample, mode, setMode } = useDemoMode(scans.length > 0);
  const reports = usingSample
    ? normaliseScans(getDemoScans())
    : normaliseScans(scans);
  const sourceLabel =
    source === "cloud-and-device"
      ? "Account history (PostgreSQL) + this device, deduped"
      : source === "device-cloud-failed"
        ? "On-device scan queue (cloud history could not load)"
        : source === "device-signed-out"
          ? "On-device scan queue (signed out)"
          : "On-device scan queue";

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
        <DemoLiveToggle mode={mode} onChange={setMode} hasRealScans={scans.length > 0} noun="reports" />
        {usingSample && <DemoBanner noun="reports" />}
        <div className="report-head">
          <div>
            <span className="eyebrow">Scan reports</span>
            <h1 style={{ marginBottom: 10 }}>Crop health reports.</h1>
            <p className="lede">
              Every leaf scan becomes a report: diagnosis, model confidence, experimental discolouration severity signal and
              treatment guidance from the verified knowledge base (no dosage invented —
              follow registered product label + local agriculture expert).
            </p>
          </div>
          <div className="report-actions">
            <Button variant="outline" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print / save PDF</Button>
            <Button variant="outline" onClick={() => {
              const list = reports || [];
              const rows = list.map((r) => `<tr><td>${r.name}${r.sample ? " (sample)" : ""}</td><td>${r.at ? new Date(r.at).toLocaleString() : "—"}</td><td>${r.label ? prettyLabel(r.label) : "No accepted diagnosis"}</td><td>${r.confidence != null ? Math.round(r.confidence * 100) + "%" : "—"}</td><td>${typeof r.discolouredCoverage === "number" ? r.discolouredCoverage + "% (experimental signal)" : "—"}</td></tr>`).join("");
              const html = `<!doctype html><html><head><meta charset="utf-8"><title>Field Report</title><style>body{font-family:system-ui;margin:32px;color:#14201a}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;text-align:left}</style></head><body><h1>Crop Health Field Report</h1><p>Generated ${new Date().toLocaleString()} · ${usingSample ? "SAMPLE / DEMO DATA — not real farmer diagnoses" : sourceLabel}</p><p>${stats.total} reports · ${stats.accepted} accepted diagnoses · ${stats.needsReview} needs review. Treatment guidance for accepted diagnoses is in the app knowledge base; no dosage invented — follow registered product label + local agriculture expert.</p><table><thead><tr><th>Scan</th><th>Date</th><th>Diagnosis</th><th>Confidence</th><th>Severity signal</th></tr></thead><tbody>${rows}</tbody></table><p>Disclaimer: model accuracy 95.35% (10,439 of 10,948, macro F1 0.9441) on PlantVillage held-out test set (controlled backgrounds); field validation pending. Confirm important diagnoses with an agriculture expert.</p></body></html>`;
              const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
              const a = document.createElement("a"); a.href = url; a.download = "field-report.html"; a.click(); URL.revokeObjectURL(url);
            }}><Download size={16} aria-hidden="true" /> Download Field Report</Button>
            <Button asChild><Link href="/scan">New leaf scan</Link></Button>
          </div>
        </div>

        <Card>
          <CardContent>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              {usingSample ? (
                <>
                  <Badge variant="warning">Demo data</Badge>
                  <span className="report-meta">
                    No real scans yet, so sample records demonstrate the layout.{" "}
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
                      ? ""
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
            <div className="kv">
              <span>Where your scans are stored</span>
              <b>{user
                ? "Cloud account history (PostgreSQL, Row Level Security) merged with this device's queue"
                : "This device only (on-device queue) — sign in to sync to your cloud account history"}</b>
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
              <div className="kv"><span>Diagnosis + confidence</span><b>On-device model output</b></div>
              <div className="kv"><span>Low confidence</span><b>Rejected — retake or expert review</b></div>
              <div className="kv"><span>Severity</span><b>Experimental discolouration signal — not a clinical grade</b></div>
              <div className="kv"><span>Treatment guidance</span><b>Verified knowledge base, per diagnosis</b></div>
              <p style={{ marginTop: 12 }}>
                No dosage invented — follow registered product label + local agriculture
                expert. Reports show symptoms, cultural/mechanical controls and prevention
                from the knowledge base.
              </p>
            </CardContent>
          </Card>
        </div>

        {usingSample && (
          <Card style={{ marginTop: 18 }}>
            <CardHeader>
              <CardTitle>Outbreak-risk trend — last 7 days (sample)</CardTitle>
              <CardDescription>Demo scores showing how the trend view looks; live scoring uses real weather + your scan history on the dashboard.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bars" role="img" aria-label={`Sample outbreak-risk trend: ${DEMO_RISK_TREND.join(", ")}`}>
                {DEMO_RISK_TREND.map((v, i) => (
                  <i key={i} title={`Sample risk ${v}/100`} style={{ height: `${v}%`, opacity: 0.45 + (v / 100) * 0.55 }} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                {DEMO_RISK_TREND.map((v, i) => (
                  <span key={i} style={{ flex: 1, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>{v}</span>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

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
                                {r.greenCoverage != null ? ` · ${r.greenCoverage}% green-leaf coverage (photo quality signal)` : ""}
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
                            <span>Severity signal (experimental)</span>
                            <span className="severity"><i className={sevClass} />{sevText}</span>
                          </div>
                          <div className="kv">
                            <span>Status</span>
                            <b>{r.sample ? "Sample demo report" : r.status}</b>
                          </div>

                          {r.label && !r.sample && (
                            <DiagnosisFeedback feedbackId={r.id} label={r.label} />
                          )}
                          {!r.label && (
                            <Button size="sm" variant="outline" style={{ marginTop: 12 }} onClick={() => sendToExpert(r)}>
                              {expertQueue.some((x) => x.id === r.id) ? "In Expert Review Queue · Pending" : "Send to Expert Review"}
                            </Button>
                          )}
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
            <CardTitle>Expert Review Queue</CardTitle>
            <CardDescription>
              Preview workflow: uncertain scans marked for expert verification are stored
              on this device with Pending status. No real agronomist is connected yet —
              nothing is sent anywhere.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {expertQueue.length === 0 ? (
              <p>No scans in the queue. Use “Send to Expert Review” on a needs-review report above.</p>
            ) : expertQueue.map((x) => (
              <div className="kv" key={x.id}>
                <span>{x.name}{x.sample ? " (sample)" : ""}<br /><small>{x.label ? prettyLabel(x.label) : "No accepted diagnosis"} · queued {new Date(x.queuedAt).toLocaleString()}</small></span>
                <Badge variant="warning">{x.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card style={{ marginTop: 18 }}>
          <CardHeader>
            <CardTitle>Scan comparison{usingSample ? " (sample data)" : ""}</CardTitle>
            <CardDescription>
              Compare two scans over time — diagnosis, confidence and the experimental
              discolouration signal. This is a monitoring aid, not clinically validated
              disease progression.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(() => {
              const list = reports || [];
              const a = list.find((r) => r.id === compareA) || list[1] || list[0];
              const b = list.find((r) => r.id === compareB) || list[0];
              if (!a || !b) return <p>Two scans are needed to compare.</p>;
              const sel = (val, set, label) => (
                <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 700 }}>{label}
                  <select value={val || ""} onChange={(e) => set(e.target.value)}
                    style={{ padding: "9px 10px", borderRadius: 10, background: "transparent", color: "inherit", border: "1px solid var(--line)" }}>
                    <option value="">Latest / previous (auto)</option>
                    {list.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} · {r.at ? new Date(r.at).toLocaleDateString() : "no date"}{r.sample ? " (sample)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              );
              const row = (label, va, vb) => (
                <div className="kv"><span>{label}</span><b>{va} → {vb}</b></div>
              );
              const conf = (r) => r.confidence != null ? `${Math.round(r.confidence * 100)}%` : "rejected";
              const sig = (r) => typeof r.discolouredCoverage === "number" ? `${r.discolouredCoverage}%` : "not recorded";
              const delta = (typeof a.discolouredCoverage === "number" && typeof b.discolouredCoverage === "number")
                ? b.discolouredCoverage - a.discolouredCoverage : null;
              return (
                <>
                  <div className="grid2">{sel(compareA, setCompareA, "Earlier scan")}{sel(compareB, setCompareB, "Later scan")}</div>
                  <div style={{ marginTop: 14 }}>
                    {row("Diagnosis", a.label ? prettyLabel(a.label) : "No accepted diagnosis", b.label ? prettyLabel(b.label) : "No accepted diagnosis")}
                    {row("Model confidence", conf(a), conf(b))}
                    {row("Date", a.at ? new Date(a.at).toLocaleDateString() : "—", b.at ? new Date(b.at).toLocaleDateString() : "—")}
                    {row("Experimental discolouration signal", sig(a), sig(b))}
                    {delta != null && (
                      <p style={{ fontSize: 13.5, marginTop: 10 }}>
                        Signal change: <b>{delta > 0 ? `+${delta}` : delta} points</b> — an experimental
                        discolouration signal only, not a clinically validated measure of
                        disease progression. Confirm important changes with an agriculture expert.
                      </p>
                    )}
                  </div>
                </>
              );
            })()}
          </CardContent>
        </Card>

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
                    <th>Scan</th><th>Date</th><th>Diagnosis</th><th>Confidence</th><th>Severity (experimental)</th><th>Status</th>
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
