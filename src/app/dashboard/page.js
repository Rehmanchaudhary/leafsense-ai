"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import AutomationCentre from "@/components/AutomationCentre";
import AccountPanel from "@/components/AccountPanel";
import { useAuth } from "@/components/AuthProvider";
import { useScanHistory } from "@/lib/useScanHistory";
import { getDemoScans, DEMO_WEATHER, DEMO_RISK_TREND } from "@/lib/demoData";
import { DemoBanner, DemoLiveToggle, useDemoMode } from "@/components/DemoMode";
import DashboardShell from "@/components/dashboard/DashboardShell";

/* Farmer dashboard.
 *
 * Real data only:
 *  - Scan history merges this device's offline queue (localStorage
 *    "scanQueue", written by /scan) with the signed-in farmer's
 *    PostgreSQL history (Supabase) when connected — deduped by
 *    clientId, unsynced device scans still shown as queued.
 *  - Demo mode (Supabase not connected) or signed out: exactly the
 *    old device-only behaviour, labelled as such. No fake account,
 *    session or cloud data is ever shown.
 *  - Weather is live from Open-Meteo and the outbreak-risk score is
 *    computed by the transparent formula in lib/risk.js — both render
 *    inside AutomationCentre with source, age and breakdown shown.
 *  - Detections-per-day bars count the merged real scan history. */

function prettyLabel(label) {
  if (!label) return "No accepted diagnosis";
  const [crop, disease] = label.split("___");
  const clean = (s) => (s || "").replace(/_/g, " ").replace(/,/g, "").trim();
  return disease ? `${clean(crop)} — ${clean(disease)}` : clean(label);
}

export default function DashboardPage() {
  const { configured, user } = useAuth();
  const { scans: realQueue, ready, cloudState, cloudError, source } = useScanHistory();
  const { demoActive, mode, setMode } = useDemoMode(realQueue.length > 0);
  /* Demo records render only in the empty state; real scans replace
   * them automatically and automation/risk below always uses real. */
  const queue = demoActive ? getDemoScans() : realQueue;
  const historyLabel =
    source === "cloud-and-device"
      ? "your account history + this device"
      : source === "device-cloud-failed"
        ? "this device (cloud history could not load)"
        : "this device";

  const latest = queue[0] || null;
  const diseasedCount = queue.filter(
    (q) => q.diagnosis?.label && !/healthy/i.test(q.diagnosis.label)
  ).length;

  /* Real detections per day for the last 7 days (this device only). */
  const last7 = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      days.push({
        label: d.toLocaleDateString(undefined, { weekday: "narrow" }),
        date: d.toDateString(),
        count: 0,
      });
    }
    for (const q of queue) {
      const at = q.at ? new Date(q.at) : null;
      if (!at || Number.isNaN(at.getTime())) continue;
      const slot = days.find((d) => d.date === at.toDateString());
      if (slot) slot.count++;
    }
    return days;
  }, [queue]);
  const maxDay = Math.max(1, ...last7.map((d) => d.count));
  const weekTotal = last7.reduce((s, d) => s + d.count, 0);

  return (
    <DashboardShell>
    <main className="page">
      <div className="wrap">
        <span className="eyebrow">Farmer dashboard</span>
        <h1>Your fields, at a glance.</h1>
        <p className="lede" style={{ marginBottom: 36 }}>
          Field weather, a transparent outbreak-risk score and alert
          automation — computed from real forecast data and your real scan
          history ({historyLabel}). Weather and history sync need connectivity;
          on-device leaf inference works offline.
          {user
              ? " Signed in: queued scans sync to your PostgreSQL account history."
              : " Sign in to sync queued scans to your account history."}
        </p>

        <DemoLiveToggle mode={mode} onChange={setMode} hasRealScans={realQueue.length > 0} noun="scans" />
        {demoActive && <DemoBanner noun="scans" />}

        <div className="grid3">
          <Card>
            <CardContent>
              <Badge variant={demoActive ? "warning" : "success"}>
                {demoActive ? "Demo data (sample)" : source === "cloud-and-device" ? "Account + device history" : "Live on this device"}
              </Badge>
              <h3 style={{ marginTop: 14 }}>{user ? "Scans in your history" : "Queued scans"}</h3>
              <div style={{ fontSize: 44, fontWeight: 850, color: "var(--lime)" }}>{queue.length}</div>
              <p>
                {demoActive
                  ? "sample records for presentation — scan a real leaf to replace them"
                  : user
                    ? "from your PostgreSQL account history and this device, deduped"
                    : "on this device — sign in to sync them to your account history"}
              </p>
              <Button asChild size="sm" style={{ marginTop: 16 }}>
                <Link href="/scan">New scan</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant={latest?.diagnosis ? "success" : "outline"}>
                {latest?.diagnosis ? "Latest diagnosis" : "No diagnosis yet"}
              </Badge>
              <h3 style={{ marginTop: 14 }}>Most recent scan</h3>
              {latest ? (
                <>
                  <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.3 }}>
                    {prettyLabel(latest.diagnosis?.label)}
                  </div>
                  <p style={{ marginTop: 8 }}>
                    {latest.name} · {new Date(latest.at).toLocaleString()}
                    {latest.diagnosis
                      ? ` · ${Math.round(latest.diagnosis.confidence * 100)}% model confidence`
                      : " · needs retake or expert review — never guessed"}
                  </p>
                </>
              ) : (
                <p>
                  No scans in your history yet. <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>Scan a leaf</Link> and
                  save it — the diagnosis, risk inputs and alert reports all
                  build from your real scans.
                </p>
              )}
              <Button asChild size="sm" variant="outline" style={{ marginTop: 16 }}>
                <Link href="/reports">View reports</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant={diseasedCount > 0 ? "warning" : "success"}>
                {demoActive ? "Sample detections (demo)" : diseasedCount > 0 ? "Disease detected" : "No disease detected yet"}
              </Badge>
              <h3 style={{ marginTop: 14 }}>Diseased detections</h3>
              <div style={{ fontSize: 44, fontWeight: 850, color: diseasedCount > 0 ? "var(--amber)" : "var(--lime)" }}>
                {diseasedCount}
              </div>
              <p>
                {demoActive
                  ? `of ${queue.length} sample scans (demo data, not real diagnoses).`
                  : `of ${queue.length} scan${queue.length === 1 ? "" : "s"} in ${historyLabel}. These detections feed the outbreak-risk score below.`}
              </p>
            </CardContent>
          </Card>
        </div>

        <AccountPanel />

        {cloudState === "failed" && (
          <Card style={{ marginTop: 18 }}>
            <CardContent>
              <Badge variant="warning">Cloud history unavailable</Badge>
              <p style={{ marginTop: 10 }}>
                Your account history could not be loaded ({cloudError}). Showing
                this device&apos;s scans only — nothing was deleted, and queued
                scans will sync when the connection works.
              </p>
            </CardContent>
          </Card>
        )}


        <Card style={{ marginTop: 18 }}>
          <CardContent>
            <Badge variant="outline">Crop Health Timeline</Badge>
            <h3 style={{ marginTop: 12 }}>Your scans over time</h3>
            {queue.length === 0 ? (
              <p>Scan the same plant every few days — each saved diagnosis appears here in date order, so changes in condition are visible. Timeline entries are scan records, not proof of disease progression.</p>
            ) : (
              <ol style={{ display: "grid", gap: 10, marginTop: 12, paddingLeft: 18 }}>
                {[...queue].sort((a, b) => new Date(a.at) - new Date(b.at)).map((scan) => (
                  <li key={scan.clientId || scan.id}>
                    <b>{new Date(scan.at).toLocaleDateString()}</b>{" — "}
                    {scan.diagnosis ? `${scan.diagnosis.label || scan.diagnosis.name || "Diagnosis"} (${Math.round((scan.diagnosis.confidence || 0) * 100)}% model confidence)` : "No reliable diagnosis — retake or expert review"}
                  </li>
                ))}
              </ol>
            )}
            <p style={{ fontSize: 13, marginTop: 10 }}>Comparing entries shows what the model reported each time; it does not by itself prove a disease is worsening — confirm with an expert before treatment decisions.</p>
          </CardContent>
        </Card>

        <AutomationCentre queue={realQueue} />

        <div className="grid2" style={{ marginTop: 18 }}>
          <Card>
            <CardContent>
              <h3>{demoActive ? "Recent activity (sample)" : "Recent activity — scan history"}</h3>
              {queue.length === 0 ? (
                <p>No scans yet. <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>Scan a leaf</Link> and save it to see it here.</p>
              ) : (
                queue.map((q, i) => (
                  <div className="kv" key={i}>
                    <span>
                      {q.name}
                      <br />
                      <small>
                        {new Date(q.at).toLocaleString()}
                        {q.diagnosis?.label ? ` · ${prettyLabel(q.diagnosis.label)}` : " · no accepted diagnosis"}
                      </small>
                    </span>
                    <b>
                      {q.greenCoverage != null ? `${q.greenCoverage}% green-leaf coverage (photo quality signal) · ` : ""}
                      {q.sample
                        ? "sample demo record"
                        : q.syncStatus === "synced"
                        ? "synced to account"
                        : q.syncStatus === "failed"
                          ? "sync failed — queued on device"
                          : q.status || "queued on device"}
                    </b>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <Badge variant={demoActive ? "warning" : "success"}>{demoActive ? "Demo counts (sample)" : `Real counts · ${historyLabel}`}</Badge>
              <h3 style={{ marginTop: 12 }}>Scans per day (last 7 days)</h3>
              <p style={{ fontSize: 13.5 }}>
                {demoActive
                  ? `${weekTotal} sample scans in the last 7 days (demo data).`
                  : weekTotal === 0
                    ? "No scans in the last 7 days yet — the bars fill from your real scan history."
                    : `${weekTotal} scan${weekTotal === 1 ? "" : "s"} in the last 7 days.`}
              </p>
              <div className="bars" role="img" aria-label={`Scans per day, last 7 days: ${last7.map((d) => d.count).join(", ")}`}>
                {last7.map((d, i) => (
                  <i
                    key={i}
                    title={`${d.count} scan(s)`}
                    style={{
                      height: `${d.count === 0 ? 4 : Math.max(14, (d.count / maxDay) * 100)}%`,
                      opacity: d.count === 0 ? 0.25 : 0.55 + (d.count / maxDay) * 0.45,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                {last7.map((d, i) => (
                  <span key={i} style={{ flex: 1, textAlign: "center", fontSize: 12, color: "var(--muted)" }}>
                    {d.label}<br />{d.count}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {demoActive && (
          <div className="grid2" style={{ marginTop: 18 }}>
            <Card><CardContent>
              <Badge variant="warning">Sample weather (demo)</Badge>
              <h3 style={{ marginTop: 12 }}>{DEMO_WEATHER.location}</h3>
              <div className="kv"><span>Temperature</span><b>{DEMO_WEATHER.tempC}°C (sample)</b></div>
              <div className="kv"><span>Humidity</span><b>{DEMO_WEATHER.humidity}% (sample)</b></div>
              <div className="kv"><span>Rain, last 7 days</span><b>{DEMO_WEATHER.rainMm7d} mm (sample)</b></div>
              <div className="kv"><span>Leaf wetness</span><b>{DEMO_WEATHER.leafWetness}</b></div>
              <p style={{ fontSize: 13, marginTop: 10 }}>Live Open-Meteo weather is in the automation centre above; this card only demonstrates the layout.</p>
            </CardContent></Card>
            <Card><CardContent>
              <Badge variant="warning">Sample risk trend (demo)</Badge>
              <h3 style={{ marginTop: 12 }}>{DEMO_WEATHER.riskLabel}: {DEMO_WEATHER.riskScore}/100</h3>
              <div className="bars" role="img" aria-label={`Sample outbreak-risk trend: ${DEMO_RISK_TREND.join(", ")}`}>
                {DEMO_RISK_TREND.map((v, i) => (
                  <i key={i} title={`Sample risk ${v}/100`} style={{ height: `${v}%`, opacity: 0.45 + (v / 100) * 0.55 }} />
                ))}
              </div>
              <p style={{ fontSize: 13, marginTop: 10 }}>Demo scores only. The real score is rule-based and transparent: 60 points weather + 40 points scan history, formula shown in the automation centre.</p>
            </CardContent></Card>
          </div>
        )}

      </div>
    </main>
    </DashboardShell>
  );
}
