/* Outbreak-risk score (0-100) — transparent, formula-driven, indicative.
 *
 * The score is the SUM of five documented components. Nothing is a
 * black box: every point is traceable to a weather aggregate or to the
 * farmer's own scan history on this device, and the dashboard shows
 * the full breakdown next to the score.
 *
 * WEATHER FAVOURABILITY (max 60) — how friendly conditions are to
 * fungal/bacterial spread over the next 24-72 hours:
 *   1. Humidity (max 25): mean relative humidity over the next 24 h.
 *      50% or below -> 0 points; rises linearly to 25 points at 90%+.
 *      points = 25 * clamp((RH - 50) / 40, 0, 1)
 *   2. Rain + leaf wetness (max 20): 10 points scaled by forecast rain
 *      over the next 72 h (full 10 at 20 mm or more) plus 10 points
 *      scaled by leaf-wetness proxy hours in the next 24 h (full 10
 *      at 12 wet hours or more).
 *      points = 10 * clamp(rain72mm / 20, 0, 1)
 *             + 10 * clamp(wetHours24 / 12, 0, 1)
 *   3. Temperature band (max 15): mean temperature over the next 24 h.
 *      Most leaf pathogens spread fastest in mild warmth, so the full
 *      15 points sit in the 18-28 °C band, tapering linearly to 0 at
 *      8 °C (too cold) and 38 °C (too hot).
 *
 * SCAN HISTORY (max 40) — what this device has actually detected:
 *   4. Diseased ratio (max 25): share of accepted diagnoses in the
 *      last 14 days whose label is not "healthy", times 25.
 *      points = 25 * diseased / accepted
 *   5. Recent detections (max 15): diseased detections in the last
 *      7 days — 0 -> 0, 1 -> 6, 2 -> 10, 3 or more -> 15.
 *
 * Bands: 0-29 low, 30-59 moderate, 60-100 high.
 *
 * Honesty rules:
 *   - This is an indicative risk signal from weather + local history,
 *     NOT a forecast guarantee and not a yield-loss prediction.
 *   - If weather is unavailable, weather components contribute nothing
 *     and the result is flagged `partial` — the score then reflects
 *     scan history only and understates total risk.
 *   - If there are no accepted scans, history components are 0 and
 *     the breakdown says so; the score reflects weather only.
 *   - Scans without an accepted diagnosis never count as diseased.
 */

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const round1 = (v) => Math.round(v * 10) / 10;

export const RISK_FORMULA_LINES = [
  "Humidity (max 25): 25 × clamp((mean RH next 24 h − 50) / 40) — full points at 90%+ humidity.",
  "Rain + leaf wetness (max 20): 10 × clamp(rain next 72 h / 20 mm) + 10 × clamp(wet-leaf proxy hours next 24 h / 12).",
  "Temperature (max 15): full points when mean temperature is 18–28 °C, tapering to 0 at 8 °C and 38 °C.",
  "Diseased ratio (max 25): 25 × (diseased ÷ accepted diagnoses in the last 14 days on this device).",
  "Recent detections (max 15): diseased detections in the last 7 days — 1 → 6, 2 → 10, 3+ → 15.",
  "Bands: 0–29 low · 30–59 moderate · 60–100 high.",
];

export const RISK_CAVEAT =
  "Indicative risk signal from forecast weather and this device's scan history — not a forecast guarantee. Confirm in the field and with an agriculture expert before spraying.";

export function isHealthyLabel(label) {
  return !!label && /healthy/i.test(label);
}

/* Summarise queued scans (localStorage "scanQueue" records written by
 * /scan: { name, at, greenCoverage, status, diagnosis, outcome,
 * modelVersion }). Only records with an accepted diagnosis count. */
export function summariseScans(scans, now = Date.now()) {
  const list = Array.isArray(scans) ? scans : [];
  const DAY = 24 * 60 * 60 * 1000;
  let accepted14 = 0;
  let diseased14 = 0;
  let diseased7 = 0;
  let latestDiseasedAt = null;
  for (const s of list) {
    const label = s?.diagnosis?.label;
    if (!label) continue;
    const at = s.at ? new Date(s.at).getTime() : NaN;
    if (!Number.isFinite(at)) continue;
    const diseased = !isHealthyLabel(label);
    if (now - at <= 14 * DAY && at <= now) {
      accepted14++;
      if (diseased) diseased14++;
    }
    if (diseased && now - at <= 7 * DAY && at <= now) diseased7++;
    if (diseased && (latestDiseasedAt == null || at > latestDiseasedAt)) {
      latestDiseasedAt = at;
    }
  }
  return { accepted14, diseased14, diseased7, latestDiseasedAt, totalQueued: list.length };
}

function temperaturePoints(tempMean24) {
  if (tempMean24 == null) return null;
  if (tempMean24 >= 18 && tempMean24 <= 28) return 15;
  if (tempMean24 < 18) return 15 * clamp01((tempMean24 - 8) / 10);
  return 15 * clamp01((38 - tempMean24) / 10);
}

/* computeRisk({ weather, scans, now })
 *   weather: normalised object from lib/weather.js, or null
 *   scans:   scanQueue records from localStorage
 * Returns { score, band, partial, components, scanSummary, caveat }
 * where each component is { key, label, points, max, available, detail }.
 * score is null only when neither weather nor any accepted scan exists
 * (nothing real to compute from — the UI shows "not enough data"). */
export function computeRisk({ weather = null, scans = [], now = Date.now() } = {}) {
  const agg = weather?.aggregates || null;
  const scanSummary = summariseScans(scans, now);
  const components = [];

  /* 1 — Humidity (max 25) */
  if (agg && agg.humidityMean24 != null) {
    const points = 25 * clamp01((agg.humidityMean24 - 50) / 40);
    components.push({
      key: "humidity", label: "Humidity (next 24 h)", max: 25, available: true,
      points: round1(points),
      detail: `Mean relative humidity ${agg.humidityMean24}% — fungal spread accelerates above ~70%.`,
    });
  } else {
    components.push({
      key: "humidity", label: "Humidity (next 24 h)", max: 25, available: false,
      points: 0, detail: "Weather unavailable — component not counted.",
    });
  }

  /* 2 — Rain + leaf wetness (max 20) */
  if (agg && agg.rainNext72Mm != null) {
    const rainPts = 10 * clamp01(agg.rainNext72Mm / 20);
    const wetPts = 10 * clamp01((agg.wetHoursNext24 ?? 0) / 12);
    components.push({
      key: "rain-wetness", label: "Rain + leaf wetness", max: 20, available: true,
      points: round1(rainPts + wetPts),
      detail: `${agg.rainNext72Mm} mm rain forecast in 72 h; leaves wet (proxy) ~${agg.wetHoursNext24 ?? 0} of the next 24 h.`,
    });
  } else {
    components.push({
      key: "rain-wetness", label: "Rain + leaf wetness", max: 20, available: false,
      points: 0, detail: "Weather unavailable — component not counted.",
    });
  }

  /* 3 — Temperature band (max 15) */
  const tempPts = agg ? temperaturePoints(agg.tempMean24) : null;
  if (tempPts != null) {
    components.push({
      key: "temperature", label: "Temperature band", max: 15, available: true,
      points: round1(tempPts),
      detail: `Mean temperature ${agg.tempMean24} °C over 24 h; most leaf pathogens peak at 18–28 °C.`,
    });
  } else {
    components.push({
      key: "temperature", label: "Temperature band", max: 15, available: false,
      points: 0, detail: "Weather unavailable — component not counted.",
    });
  }

  /* 4 — Diseased ratio, last 14 days (max 25) */
  if (scanSummary.accepted14 > 0) {
    const ratio = scanSummary.diseased14 / scanSummary.accepted14;
    components.push({
      key: "diseased-ratio", label: "Diseased ratio (14 days)", max: 25, available: true,
      points: round1(25 * ratio),
      detail: `${scanSummary.diseased14} of ${scanSummary.accepted14} accepted diagnoses on this device were diseased.`,
    });
  } else {
    components.push({
      key: "diseased-ratio", label: "Diseased ratio (14 days)", max: 25, available: false,
      points: 0,
      detail: "No accepted diagnoses on this device in 14 days — component contributes 0, so the score reflects weather only.",
    });
  }

  /* 5 — Recent diseased detections, last 7 days (max 15) */
  const recentTable = [0, 6, 10, 15];
  const recentPts = recentTable[Math.min(3, scanSummary.diseased7)];
  components.push({
    key: "recent-detections", label: "Recent detections (7 days)", max: 15,
    available: scanSummary.totalQueued > 0,
    points: recentPts,
    detail: scanSummary.totalQueued > 0
      ? `${scanSummary.diseased7} diseased detection(s) in the last 7 days on this device.`
      : "No scans queued on this device yet — component contributes 0.",
  });

  const anyAvailable = components.some((c) => c.available);
  const partial = components.some((c) => !c.available);
  const score = anyAvailable
    ? Math.min(100, Math.round(components.reduce((s, c) => s + c.points, 0)))
    : null;
  const band =
    score == null ? "unknown" : score >= 60 ? "high" : score >= 30 ? "moderate" : "low";

  return { score, band, partial, components, scanSummary, caveat: RISK_CAVEAT };
}
