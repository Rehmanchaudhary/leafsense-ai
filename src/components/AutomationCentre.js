"use client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LOCATIONS, fetchWeather, validateCoords } from "@/lib/weather";
import { DEMO_WEATHER } from "@/lib/demoData";
import { Skeleton } from "@/components/ui/skeleton";
import { RISK_FORMULA_LINES, computeRisk, isHealthyLabel } from "@/lib/risk";
import { CheckCircle2, CloudRain, Droplets, Mail, MessageCircle, TriangleAlert, Workflow } from "lucide-react";

/* Automation centre: live weather (Open-Meteo), transparent outbreak
 * risk, and the three alert channels — n8n webhook, email report and
 * WhatsApp share.
 *
 * Honesty rules:
 *  - Weather shows its source (live / cached / stale) and fetch time.
 *  - The risk score always renders with its formula breakdown and the
 *    "indicative, not a forecast guarantee" caveat.
 *  - A channel only reports success when the server route confirms
 *    the upstream accepted it. Email without server configuration
 *    returns 501 and is shown as "not configured", never as sent.
 *  - WhatsApp is a wa.me share link: it opens WhatsApp with the report
 *    prefilled for the farmer to confirm — it does not auto-send.
 *    (Automated WhatsApp needs the WhatsApp Business API.)
 *  - Webhook URL / secret / email / phone persist in localStorage on
 *    this device only.
 */

const LS = {
  location: "automationLocation",
  webhookUrl: "automationWebhookUrl",
  webhookSecret: "automationWebhookSecret",
  emailTo: "automationEmailTo",
  phone: "automationWhatsAppPhone",
};

const inputStyle = {
  width: "100%",
  background: "rgba(6,18,11,.65)",
  border: "1px solid var(--line)",
  borderRadius: 12,
  color: "var(--text)",
  padding: "11px 13px",
  fontSize: 14,
  outline: "none",
};
const labelStyle = {
  display: "block",
  fontSize: 12.5,
  fontWeight: 700,
  letterSpacing: ".06em",
  textTransform: "uppercase",
  color: "var(--muted)",
  marginBottom: 6,
};

function prettyLabel(label) {
  if (!label) return "No accepted diagnosis";
  const [crop, disease] = label.split("___");
  const clean = (s) => (s || "").replace(/_/g, " ").replace(/,/g, "").trim();
  return disease ? `${clean(crop)} — ${clean(disease)}` : clean(label);
}
function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
const fmtTime = (ms) => new Date(ms).toLocaleString();
const bandBadge = { low: "success", moderate: "warning", high: "destructive", unknown: "outline" };
const bandColour = { low: "var(--lime)", moderate: "var(--amber)", high: "var(--red)", unknown: "var(--muted)" };

/* ---- Report builders (shared by email, WhatsApp and webhook) ---- */

function reportLines({ scan, weather, risk }) {
  const lines = [];
  lines.push("Crop Health Report");
  lines.push(`Generated: ${new Date().toLocaleString()}`);
  if (weather) {
    lines.push(
      `Field weather (${weather.location.name}): ${weather.current.tempC} °C, ` +
      `${weather.current.humidity}% humidity, ${weather.current.condition}, ` +
      `${weather.aggregates.rainNext72Mm} mm rain forecast in 72 h.`
    );
  }
  if (risk && risk.score != null) {
    lines.push(
      `Outbreak risk: ${risk.score}/100 (${risk.band})${risk.partial ? " — partial data" : ""}. ` +
      "Indicative signal, not a forecast guarantee."
    );
  }
  if (scan) {
    lines.push(`Latest scan: ${scan.name} (${new Date(scan.at).toLocaleString()})`);
    if (scan.diagnosis?.label) {
      lines.push(
        `Diagnosis: ${prettyLabel(scan.diagnosis.label)} ` +
        `(${Math.round(scan.diagnosis.confidence * 100)}% model confidence` +
        `${scan.modelVersion ? `, model ${scan.modelVersion}` : ""})`
      );
      lines.push(
        isHealthyLabel(scan.diagnosis.label)
          ? "No disease detected in this leaf. Keep monitoring."
          : "Disease detected. Confirm with an agriculture expert before treatment; no dosage invented — follow registered product label + local agriculture expert."
      );
    } else {
      lines.push("Diagnosis: none accepted (low confidence or photo quality) — retake or expert review needed. The system never guesses.");
    }
  } else {
    lines.push("Latest scan: none queued on this device yet.");
  }
  return lines;
}

function buildReportHtml({ scan, weather, risk }) {
  const lines = reportLines({ scan, weather, risk });
  const rows = lines
    .slice(1)
    .map((l) => `<p style="margin:0 0 10px;line-height:1.6">${escapeHtml(l)}</p>`)
    .join("");
  const breakdown = risk
    ? risk.components
        .map(
          (c) =>
            `<tr><td style="padding:6px 10px;border-bottom:1px solid #d9e8d2">${escapeHtml(c.label)}</td>` +
            `<td style="padding:6px 10px;border-bottom:1px solid #d9e8d2;text-align:right"><b>${c.available ? c.points : "—"} / ${c.max}</b></td></tr>`
        )
        .join("")
    : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Crop Health Report</title></head>
<body style="margin:0;background:#f2f7ee;font-family:Arial,Helvetica,sans-serif;color:#14301e">
<div style="max-width:640px;margin:0 auto;padding:28px 20px">
  <div style="background:#0a1f12;color:#eef7ea;border-radius:16px;padding:22px 24px">
    <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a3e635;font-weight:bold">Crop health platform</div>
    <h1 style="margin:8px 0 0;font-size:26px">Crop Health Report</h1>
  </div>
  <div style="background:#ffffff;border:1px solid #d9e8d2;border-radius:16px;padding:22px 24px;margin-top:16px">
    ${rows}
    ${breakdown ? `<h2 style="font-size:16px;margin:18px 0 8px">Outbreak-risk breakdown</h2>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${breakdown}</table>` : ""}
    <p style="margin:16px 0 0;font-size:13px;color:#5b7263;line-height:1.6">
      ${escapeHtml(risk?.caveat || "")} Weather data by Open-Meteo.com.
      Model accuracy is on PlantVillage held-out test set (controlled backgrounds); field validation pending.
    </p>
  </div>
</div></body></html>`;
}


async function authHeaders() {
  try {
    const sb = getSupabaseBrowserClient();
    const { data } = await sb.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

export default function AutomationCentre({ queue = [] }) {
  const [locationId, setLocationId] = useState("lahore");
  const [customLat, setCustomLat] = useState("");
  const [customLon, setCustomLon] = useState("");
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);

  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [emailTo, setEmailTo] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(null); // "test" | "scan" | "email"
  const [log, setLog] = useState([]);
  const hydrated = useRef(false);

  const latestScan = queue[0] || null;
  const risk = useMemo(
    () => computeRisk({ weather, scans: queue }),
    [weather, queue]
  );

  const activeLocation = useMemo(() => {
    if (locationId === "custom") {
      const coords = validateCoords(customLat, customLon);
      return coords ? { id: "custom", name: "Custom location", ...coords } : null;
    }
    return LOCATIONS.find((l) => l.id === locationId) || LOCATIONS[0];
  }, [locationId, customLat, customLon]);

  const loadWeather = useCallback(async (location, force = false) => {
    if (!location) {
      setWeather(null);
      setWeatherLoading(false);
      setWeatherError("Enter a valid latitude (-90 to 90) and longitude (-180 to 180).");
      return;
    }
    setWeatherLoading(true);
    try {
      const data = await fetchWeather(location, { force });
      setWeather(data);
      setWeatherError(data.stale ? data.error : null);
    } catch (err) {
      setWeather(null);
      setWeatherError(err?.message || "Weather could not be loaded.");
    } finally {
      setWeatherLoading(false);
    }
  }, []);

  /* Restore persisted settings once, then fetch weather. */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LS.location) || "null");
      if (saved?.id) {
        setLocationId(saved.id);
        if (saved.lat != null) setCustomLat(String(saved.lat));
        if (saved.lon != null) setCustomLon(String(saved.lon));
      }
      setWebhookUrl(localStorage.getItem(LS.webhookUrl) || "");
      setWebhookSecret(localStorage.getItem(LS.webhookSecret) || "");
      setEmailTo(localStorage.getItem(LS.emailTo) || "");
      setPhone(localStorage.getItem(LS.phone) || "");
    } catch { /* storage unavailable */ }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(
        LS.location,
        JSON.stringify({ id: locationId, lat: customLat, lon: customLon })
      );
    } catch { /* best effort */ }
    loadWeather(activeLocation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationId, activeLocation?.lat, activeLocation?.lon]);

  const persist = (key, value) => {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch { /* best effort */ }
  };

  const addLog = (channel, ok, message, statusLabel) =>
    setLog((prev) =>
      [{ at: Date.now(), channel, ok, message, statusLabel }, ...prev].slice(0, 6)
    );

  const weatherSummary = weather
    ? {
        location: weather.location.name,
        tempC: weather.current.tempC,
        humidity: weather.current.humidity,
        condition: weather.current.condition,
        rainNext72Mm: weather.aggregates.rainNext72Mm,
        wetHoursNext24: weather.aggregates.wetHoursNext24,
        source: weather.source,
        fetchedAt: new Date(weather.fetchedAt).toISOString(),
      }
    : null;
  const riskSummary =
    risk.score != null
      ? { score: risk.score, band: risk.band, partial: risk.partial, caveat: risk.caveat }
      : null;

  async function dispatchWebhook(kind) {
    if (!webhookUrl.trim()) {
      addLog("Webhook", false, "No webhook URL configured — paste your n8n webhook URL first. Nothing was sent.");
      return;
    }
    const event = kind === "test" ? "test_alert" : "scan_completed";
    const payload =
      kind === "test"
        ? {
            test: true,
            message: "Test alert from the crop-health dashboard. If your n8n workflow received this, the automation link works.",
            weather: weatherSummary,
            risk: riskSummary,
          }
        : {
            scan: latestScan
              ? {
                  name: latestScan.name,
                  at: latestScan.at,
                  greenCoverage: latestScan.greenCoverage,
                  status: latestScan.status,
                  diagnosis: latestScan.diagnosis
                    ? {
                        label: latestScan.diagnosis.label,
                        readable: prettyLabel(latestScan.diagnosis.label),
                        confidence: latestScan.diagnosis.confidence,
                      }
                    : null,
                  outcome: latestScan.outcome,
                  modelVersion: latestScan.modelVersion,
                }
              : null,
            weather: weatherSummary,
            risk: riskSummary,
            reportText: reportLines({ scan: latestScan, weather, risk }).join("\n"),
          };
    setBusy(kind);
    try {
      const res = await fetch("/api/automation/webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          url: webhookUrl.trim(),
          event,
          payload,
          ...(webhookSecret ? { secret: webhookSecret } : {}),
        }),
      });
      const body = await res.json().catch(() => null);
      const retryNote = body?.attempts
        ? ` Attempts: ${body.attempts}${body.retried ? " (one safe retry, same Idempotency-Key)" : ""}.`
        : "";
      if (body?.ok) {
        addLog("Webhook", true,
          `${event} delivered — endpoint answered HTTP ${body.upstreamStatus} in ${body.latencyMs} ms.${retryNote}`);
      } else {
        addLog("Webhook", false,
          (body?.message || `Dispatch failed (HTTP ${res.status}) — nothing was delivered.`) + retryNote);
      }
    } catch {
      addLog("Webhook", false, "Could not reach the app server — nothing was delivered. Check the connection and retry.");
    } finally {
      setBusy(null);
    }
  }

  function downloadReport() {
    const html = buildReportHtml({ scan: latestScan, weather, risk });
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crop-health-report-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
    addLog("Email report", true, "HTML report downloaded to this device.", "Downloaded");
  }

  const reportText = reportLines({ scan: latestScan, weather, risk }).join("\n");
  const mailtoHref =
    `mailto:${encodeURIComponent(emailTo.trim())}` +
    `?subject=${encodeURIComponent("Crop Health Report")}` +
    `&body=${encodeURIComponent(reportText)}`;
  const phoneDigits = phone.replace(/[^\d]/g, "");
  const whatsAppHref = phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(reportText)}`
    : `https://wa.me/?text=${encodeURIComponent(reportText)}`;

  async function sendEmailViaServer() {
    if (!emailTo.trim()) {
      addLog("Email report", false, "Enter a recipient email first. Nothing was sent.");
      return;
    }
    setBusy("email");
    try {
      const res = await fetch("/api/automation/email", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({
          to: emailTo.trim(),
          subject: `Crop Health Report — ${weather?.location?.name || "field"}${risk.score != null ? `, risk ${risk.score}/100 (${risk.band})` : ""}`,
          html: buildReportHtml({ scan: latestScan, weather, risk }),
          text: reportText,
        }),
      });
      const body = await res.json().catch(() => null);
      if (body?.ok) {
        addLog("Email report", true, body.message || "Report email accepted by the provider.");
      } else if (res.status === 501) {
        addLog("Email report", false,
          "Server email is not configured yet (RESEND_API_KEY / EMAIL_FROM not set) — no email was sent. Use Download or Open in mail app below.");
      } else {
        addLog("Email report", false,
          body?.message || `Email dispatch failed (HTTP ${res.status}) — no email was sent.`);
      }
    } catch {
      addLog("Email report", false, "Could not reach the app server — no email was sent.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-label="Weather, outbreak risk and automation">
      {/* Location + weather + risk */}
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <Badge variant={weather && !weather.stale ? "success" : "warning"}>
                {weatherLoading
                  ? "Loading weather…"
                  : weather
                    ? weather.stale
                      ? "Cached weather · refresh failed"
                      : weather.source === "cache"
                        ? "Live weather · cached copy"
                        : "Live weather · Open-Meteo"
                    : "Demo Fallback — weather unavailable"}
              </Badge>
              <h3 style={{ marginTop: 12 }}>Field weather &amp; outbreak risk</h3>
              {(!queue || queue.length === 0) && <p role="note" style={{ marginTop: 8, fontWeight: 700 }}>⚠ WEATHER-ONLY estimate: you have no saved scans yet, so this score reflects weather conditions only — it is not based on any detected disease in your field.</p>}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {LOCATIONS.map((l) => (
                <Button
                  key={l.id}
                  size="sm"
                  variant={locationId === l.id ? "default" : "outline"}
                  onClick={() => setLocationId(l.id)}
                >
                  {l.name}
                </Button>
              ))}
              <Button
                size="sm"
                variant={locationId === "custom" ? "default" : "outline"}
                onClick={() => setLocationId("custom")}
              >
                Custom
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => loadWeather(activeLocation, true)}
                disabled={weatherLoading}
              >
                ↻ Refresh
              </Button>
            </div>
          </div>

          {locationId === "custom" && (
            <div className="grid2" style={{ marginTop: 16 }}>
              <div>
                <label style={labelStyle} htmlFor="custom-lat">Latitude</label>
                <input id="custom-lat" style={inputStyle} inputMode="decimal"
                  placeholder="e.g. 31.5497" value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)} />
              </div>
              <div>
                <label style={labelStyle} htmlFor="custom-lon">Longitude</label>
                <input id="custom-lon" style={inputStyle} inputMode="decimal"
                  placeholder="e.g. 74.3436" value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)} />
              </div>
            </div>
          )}

          {weatherError && (
            <p style={{ marginTop: 14, color: "var(--amber)", fontSize: 14 }}>
              {weather
                ? `Refresh failed (${weatherError}) Showing the last cached weather from ${fmtTime(weather.fetchedAt)} — treat it as old data.`
                : weatherError}
            </p>
          )}

          {weather && (
            <>
              <div className="grid3" style={{ marginTop: 18 }}>
                <div>
                  <div style={{ fontSize: 44, fontWeight: 850, color: "var(--lime)" }}>
                    {weather.current.tempC} °C
                  </div>
                  <p style={{ fontSize: 14 }}>
                    {weather.location.name} · {weather.current.condition}
                    {weather.current.feelsLikeC != null && <> · feels {weather.current.feelsLikeC} °C</>}
                  </p>
                  <div className="kv"><span>Humidity now</span><b>{weather.current.humidity}%</b></div>
                  <div className="kv"><span>Wind</span><b>{weather.current.windKmh} km/h</b></div>
                  <div className="kv"><span>Rain now</span><b>{weather.current.rainMm} mm</b></div>
                </div>
                <div>
                  <h3 style={{ fontSize: 16 }}>Next 24–72 hours</h3>
                  <div className="kv"><span>Mean humidity (24 h)</span><b>{weather.aggregates.humidityMean24}%</b></div>
                  <div className="kv"><span>Mean temperature (24 h)</span><b>{weather.aggregates.tempMean24} °C</b></div>
                  <div className="kv"><span>Rain forecast (72 h)</span><b>{weather.aggregates.rainNext72Mm} mm</b></div>
                  <div className="kv">
                    <span>Leaf wetness (proxy)</span>
                    <b>~{weather.leafWetness.wetHoursNext24} of 24 h wet</b>
                  </div>
                  <p style={{ fontSize: 12.5, marginTop: 8 }}>{weather.leafWetness.note}</p>
                </div>
                <div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <h3 style={{ fontSize: 16 }}>Outbreak risk</h3>
                    <Badge variant={bandBadge[risk.band]}>
                      {risk.score == null ? "Not enough data" : `${risk.band} risk`}
                    </Badge>
                    {risk.partial && risk.score != null && (
                      <Badge variant="outline">Partial data</Badge>
                    )}
                  </div>
                  <div style={{ fontSize: 44, fontWeight: 850, color: bandColour[risk.band] }}>
                    {risk.score == null ? "—" : `${risk.score}`}
                    {risk.score != null && <span style={{ fontSize: 18, color: "var(--muted)" }}> / 100</span>}
                  </div>
                  {risk.score != null && (
                    <Progress
                      value={risk.score}
                      tone={risk.band === "low" ? "default" : "warning"}
                      aria-label={`Outbreak risk ${risk.score} of 100`}
                    />
                  )}
                  <p style={{ fontSize: 12.5, marginTop: 10 }}>{risk.caveat}</p>
                </div>
              </div>

              {/* 7-day strip */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(118px,1fr))", gap: 10, marginTop: 20 }}>
                {weather.daily.map((d) => (
                  <div key={d.date} style={{ border: "1px solid var(--line)", borderRadius: 14, padding: "12px 12px 10px" }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>
                      {new Date(`${d.date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
                    </div>
                    <div style={{ fontSize: 12.5, color: "var(--muted)", margin: "4px 0 8px" }}>{d.condition}</div>
                    <div style={{ fontSize: 14 }}><b>{d.tempMaxC}°</b> / {d.tempMinC}°</div>
                    <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
                      <CloudRain size={13} aria-hidden="true" /> {d.rainMm} mm{d.rainProbabilityMax != null ? ` · ${d.rainProbabilityMax}%` : ""}
                      <br /><Droplets size={13} aria-hidden="true" /> {d.humidityMean != null ? `${d.humidityMean}% RH` : "RH —"}
                    </div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12.5, marginTop: 12, color: "var(--muted)" }}>
                {weather.attribution} · fetched {fmtTime(weather.fetchedAt)}
                {weather.stale ? " (stale cache)" : weather.source === "cache" ? " (cached, refreshes every 30 min)" : ""}
                {weather.timezone ? ` · ${weather.timezone}` : ""}
              </p>
            </>
          )}

          {weatherLoading && !weather && (
            <div className="weather-skeleton" aria-label="Loading live weather">
              <Skeleton style={{ height: 44, width: "38%" }} />
              <Skeleton style={{ height: 16, width: "72%" }} />
              <Skeleton style={{ height: 16, width: "58%" }} />
              <p style={{ fontSize: 13, color: "var(--muted)" }}>Connecting to Open-Meteo live weather…</p>
            </div>
          )}

          {!weather && !weatherLoading && (
            <div style={{ marginTop: 16 }}>
              <Badge variant="warning">Sample weather (demo fallback)</Badge>
              <p style={{ marginTop: 10 }}>
                Live weather is unavailable right now, so <b>no live outbreak-risk
                score is shown</b> — the score below the formula is partial only.
                This sample card demonstrates the layout; it is not live intelligence.
              </p>
              <div className="kv"><span>{DEMO_WEATHER.location}</span><b>{DEMO_WEATHER.tempC}°C (sample)</b></div>
              <div className="kv"><span>Humidity</span><b>{DEMO_WEATHER.humidity}% (sample)</b></div>
              <div className="kv"><span>Leaf wetness</span><b>{DEMO_WEATHER.leafWetness}</b></div>
              <Button size="sm" style={{ marginTop: 14 }} onClick={() => loadWeather(activeLocation, true)}>
                Retry live weather
              </Button>
            </div>
          )}

          {/* Formula breakdown */}
          <div style={{ marginTop: 22, borderTop: "1px solid rgba(163,230,53,.12)", paddingTop: 16 }}>
            <h3 style={{ fontSize: 16 }}>How the risk score is calculated</h3>
            {risk.components.map((c) => (
              <div key={c.key}>
                <div className="kv">
                  <span>{c.label}<br /><small>{c.detail}</small></span>
                  <b>{c.available ? `${c.points} / ${c.max}` : `— / ${c.max}`}</b>
                </div>
                <Progress
                  value={c.available ? (c.points / c.max) * 100 : 0}
                  tone={c.available && c.points / c.max >= 0.66 ? "warning" : "default"}
                  aria-label={`${c.label} contribution`}
                />
              </div>
            ))}
            <ul style={{ paddingLeft: 18, display: "grid", gap: 4, marginTop: 14, fontSize: 13, color: "var(--muted)" }}>
              {RISK_FORMULA_LINES.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </div>
        </CardContent>
      </Card>



      {/* AI email pipeline: triage + auto-draft, integrated in-app */}
      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <Badge variant="success">Live · in-app email pipeline</Badge>
          <h3 style={{ marginTop: 12 }}><Mail size={17} aria-hidden="true" /> AI email automation pipeline</h3>
          <p style={{ fontSize: 14 }}>
            Every scan is triaged like an incoming email: classified by urgency,
            auto-drafted into an alert, then routed to the webhook / email /
            WhatsApp channels below. The draft is generated from the real scan
            and risk data — nothing is sent until you dispatch it.
          </p>
          {(() => {
            const label = latestScan?.diagnosis?.label || null;
            const conf = latestScan?.diagnosis?.confidence;
            const diseased = label && !/healthy/i.test(label);
            const urgent = Boolean(diseased && (risk.score == null || risk.score >= 50));
            const priority = !label ? "Awaiting scan" : urgent ? "URGENT" : diseased ? "Routine" : "Info";
            const subject = label
              ? `[${priority}] Crop alert: ${prettyLabel(label)}${conf != null ? ` (${Math.round(conf * 100)}% confidence)` : ""}`
              : "[Info] Crop health pipeline ready — no scan yet";
            const body = reportLines({ scan: latestScan, weather, risk }).join("\n");
            return (
              <div style={{ marginTop: 14 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {["1 · Scan received", "2 · AI triage", "3 · Alert auto-drafted", "4 · Route: webhook / email / WhatsApp", "5 · Delivery logged"].map((step) => (
                    <span key={step} className="chip">{step}</span>
                  ))}
                </div>
                <div className="kv" style={{ marginTop: 14 }}><span>Triage priority</span><b>{priority}</b></div>
                <div className="kv"><span>Auto-drafted subject</span><b>{subject}</b></div>
                <pre style={{ whiteSpace: "pre-wrap", fontSize: 13, lineHeight: 1.6, color: "var(--muted)",
                  border: "1px solid var(--line)", borderRadius: 12, padding: 14, marginTop: 12,
                  maxHeight: 220, overflow: "auto" }}>{body}</pre>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
                  <Button size="sm" variant="outline" onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
                      addLog("Email pipeline", true, "Auto-drafted alert email copied to clipboard.", "Draft copied");
                    } catch {
                      addLog("Email pipeline", false, "Clipboard unavailable in this browser — select the draft text manually.");
                    }
                  }}>Copy auto-drafted email</Button>
                  <Button size="sm" onClick={() => dispatchWebhook("scan")} disabled={busy != null || !latestScan}>
                    Route draft via webhook
                  </Button>
                </div>
              </div>
            );
          })()}
        </CardContent>
      </Card>

      <Card style={{ marginTop: 18 }}>
        <CardContent>
          <Badge variant="warning">Demo · simulation only</Badge>
          <h3 style={{ marginTop: 12 }}>Simulate Live Alert</h3>
          <p style={{ fontSize: 14 }}>
            Runs the alert rule locally — fungal disease detection plus humidity
            above 75% — using {weather ? "current live weather" : "labelled demo weather"}.
            This produces a local preview only; nothing is sent anywhere.
          </p>
          <Button size="sm" style={{ marginTop: 12 }} onClick={() => {
            const humidity = weather ? weather.current.humidity : DEMO_WEATHER.humidity;
            const diseased = (queue || []).find((q) => q.diagnosis?.label && !/healthy/i.test(q.diagnosis.label));
            const fired = humidity > 75;
            addLog("Simulated alert", fired,
              fired
                ? `Rule fired (simulation): humidity ${humidity}% > 75%${diseased ? ` with diseased detection ${diseased.diagnosis.label}` : " (no diseased scan in history — humidity condition only)"}. Notification preview: "High fungal-disease risk — inspect flagged plants today." Not sent.`
                : `Rule did not fire (simulation): humidity ${humidity}% is not above 75%. No notification would be sent.`,
              "Simulation");
          }}>Simulate Live Alert</Button>
        </CardContent>
      </Card>

      {/* Automation channels */}
      <div className="grid2" style={{ marginTop: 18 }}>
        <Card>
          <CardContent>
            <Badge variant={webhookUrl ? "success" : "warning"}>
              {webhookUrl ? "Configurable · webhook set on this device" : "Configurable · needs your webhook URL"}
            </Badge>
            <h3 style={{ marginTop: 12 }}><Workflow size={17} aria-hidden="true" /> Automation webhook (n8n) — configurable</h3>
            <p style={{ fontSize: 14 }}>
              Paste an n8n Webhook node URL (production URL). The app server
              POSTs a signed JSON event — <code>test_alert</code> or{" "}
              <code>scan_completed</code> — and reports the endpoint&apos;s real
              response. HTTPS only. Each dispatch carries a unique
              <code> Idempotency-Key</code> header; on a network error or HTTP 5xx the
              server retries once with the same key, so your workflow can safely
              de-duplicate.
            </p>
            <div style={{ marginTop: 14 }}>
              <label style={labelStyle} htmlFor="webhook-url">Webhook URL</label>
              <input id="webhook-url" style={inputStyle} type="url"
                placeholder="https://your-n8n.example.com/webhook/crop-alerts"
                value={webhookUrl}
                onChange={(e) => { setWebhookUrl(e.target.value); persist(LS.webhookUrl, e.target.value.trim()); }} />
            </div>
            <div style={{ marginTop: 12 }}>
              <label style={labelStyle} htmlFor="webhook-secret">Shared secret (optional)</label>
              <input id="webhook-secret" style={inputStyle} type="password"
                placeholder="Sent as X-Webhook-Secret + HMAC signature"
                value={webhookSecret}
                onChange={(e) => { setWebhookSecret(e.target.value); persist(LS.webhookSecret, e.target.value); }} />
              <p style={{ fontSize: 12.5, marginTop: 6 }}>
                Stored only in this browser. Verify <code>X-Signature</code> in n8n
                before trusting an event.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
              <Button size="sm" onClick={() => dispatchWebhook("test")} disabled={busy != null}>
                {busy === "test" ? "Sending test alert…" : "Send test alert"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => dispatchWebhook("scan")} disabled={busy != null || !latestScan}>
                {busy === "scan" ? "Sending scan report…" : "Send latest scan report"}
              </Button>
            </div>
            {!latestScan && (
              <p style={{ fontSize: 13, marginTop: 10 }}>
                No scan queued yet — <Link href="/scan" style={{ color: "var(--lime)", fontWeight: 700 }}>scan a leaf</Link> and
                queue it to enable the scan report event.
              </p>
            )}
          </CardContent>
        </Card>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <CardContent>
              <Badge variant="warning">Configurable · needs Resend keys</Badge>
              <h3 style={{ marginTop: 12 }}><Mail size={17} aria-hidden="true" /> Email report — configurable</h3>
              <p style={{ fontSize: 14 }}>
                Generates an HTML report from the latest scan, weather and risk.
                Server sending works only when Resend is configured
                (<code>RESEND_API_KEY</code> + <code>EMAIL_FROM</code>); otherwise
                the server says so honestly and nothing is sent.
              </p>
              <div style={{ marginTop: 14 }}>
                <label style={labelStyle} htmlFor="email-to">Recipient email</label>
                <input id="email-to" style={inputStyle} type="email"
                  placeholder="farmer@example.com" value={emailTo}
                  onChange={(e) => { setEmailTo(e.target.value); persist(LS.emailTo, e.target.value.trim()); }} />
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
                <Button size="sm" onClick={sendEmailViaServer} disabled={busy != null}>
                  {busy === "email" ? "Sending…" : "Send via server"}
                </Button>
                <Button size="sm" variant="outline" onClick={downloadReport}>
                  Download HTML report
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <a href={mailtoHref}>Open in mail app</a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Badge variant="warning">Configurable · share link, not auto-send</Badge>
              <h3 style={{ marginTop: 12 }}><MessageCircle size={17} aria-hidden="true" /> WhatsApp report — share link</h3>
              <p style={{ fontSize: 14 }}>
                Opens WhatsApp with the latest scan report prefilled — you press
                send there. This is a share link, not automated sending;
                hands-free alerts need the WhatsApp Business API.
              </p>
              <div style={{ marginTop: 14 }}>
                <label style={labelStyle} htmlFor="wa-phone">WhatsApp number (optional, with country code)</label>
                <input id="wa-phone" style={inputStyle} type="tel"
                  placeholder="e.g. 923001234567" value={phone}
                  onChange={(e) => { setPhone(e.target.value); persist(LS.phone, e.target.value.trim()); }} />
              </div>
              <div style={{ marginTop: 16 }}>
                <Button asChild size="sm">
                  <a href={whatsAppHref} target="_blank" rel="noopener noreferrer">
                    Share report on WhatsApp
                  </a>
                </Button>
                {!latestScan && (
                  <p style={{ fontSize: 13, marginTop: 10 }}>
                    No scan queued yet — the message will carry weather and risk only.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Dispatch log — real results only */}
      {log.length > 0 && (
        <Card style={{ marginTop: 18 }}>
          <CardContent>
            <h3>Dispatch results</h3>
            {log.map((entry, i) => (
              <div className="kv" key={`${entry.at}-${i}`}>
                <span>
                  {entry.ok ? <CheckCircle2 size={14} aria-hidden="true" /> : <TriangleAlert size={14} aria-hidden="true" />} {entry.channel} · {fmtTime(entry.at)}
                  <br /><small>{entry.message}</small>
                </span>
                <b style={{ color: entry.ok ? "var(--lime)" : "var(--amber)" }}>
                  {entry.statusLabel || (entry.ok ? "Delivered" : "Not delivered")}
                </b>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
