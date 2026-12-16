/* Field weather from Open-Meteo (free forecast API, no key required).
 *
 * What this module does
 *   - fetchWeather(location): current conditions + 7-day forecast for a
 *     { name, lat, lon } location, normalised into the shape the
 *     dashboard and the outbreak-risk model consume.
 *   - Results are cached in localStorage for 30 minutes. If a refresh
 *     fails (offline, API down) the last cached copy is returned with
 *     `stale: true` and the error attached, so the UI can show real
 *     numbers labelled with their age instead of inventing fresh ones.
 *     Only when there is no cache at all does fetchWeather throw.
 *   - Leaf wetness is a PROXY, not a sensor reading: Open-Meteo has no
 *     leaf-wetness variable, so an hour counts as "wet" when relative
 *     humidity is >= 90%, precipitation is falling, or the dew-point
 *     spread (temperature - dew point) is <= 1.5 °C. The UI labels it
 *     as a proxy wherever it is shown.
 *
 * Attribution: weather data by Open-Meteo.com (CC BY 4.0). The dashboard
 * shows the attribution line next to the weather cards.
 */

export const LOCATIONS = [
  { id: "lahore", name: "Lahore", lat: 31.5497, lon: 74.3436 },
  { id: "gujranwala", name: "Gujranwala", lat: 32.1877, lon: 74.1945 },
  { id: "faisalabad", name: "Faisalabad", lat: 31.4504, lon: 73.135 },
  { id: "multan", name: "Multan", lat: 30.1575, lon: 71.5249 },
  { id: "sahiwal", name: "Sahiwal", lat: 30.6682, lon: 73.1114 },
  { id: "bahawalpur", name: "Bahawalpur", lat: 29.3544, lon: 71.6911 },
];

const CACHE_PREFIX = "weatherCache:v1:";
const CACHE_TTL_MS = 30 * 60 * 1000; // fresh for 30 minutes
const FETCH_TIMEOUT_MS = 10000;

export function validateCoords(lat, lon) {
  const la = Number(lat);
  const lo = Number(lon);
  if (!Number.isFinite(la) || la < -90 || la > 90) return null;
  if (!Number.isFinite(lo) || lo < -180 || lo > 180) return null;
  return { lat: la, lon: lo };
}

export function buildOpenMeteoUrl({ lat, lon }) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,is_day",
    hourly: "temperature_2m,relative_humidity_2m,precipitation,dew_point_2m",
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
    forecast_days: "7",
    timezone: "auto",
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

/* Short labels for WMO weather codes (the codes Open-Meteo returns). */
const WEATHER_CODES = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
  56: "Freezing drizzle", 57: "Freezing drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain",
  66: "Freezing rain", 67: "Freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Light showers", 81: "Showers", 82: "Violent showers",
  85: "Snow showers", 86: "Snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
};
export function weatherCodeLabel(code) {
  return WEATHER_CODES[code] || "Unknown conditions";
}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const mean = (arr) => {
  const xs = arr.filter((v) => v != null);
  return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null;
};
const sum = (arr) => arr.filter((v) => v != null).reduce((s, v) => s + v, 0);

/* Normalise a raw Open-Meteo response. Pure function (no fetch, no
 * storage) so it can be unit-tested outside the browser. */
export function normaliseOpenMeteo(json, location) {
  if (!json || typeof json !== "object" || !json.current) {
    throw new Error("Weather service returned an unexpected response.");
  }
  const c = json.current;
  const hourly = json.hourly || {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const hTemp = hourly.temperature_2m || [];
  const hRh = hourly.relative_humidity_2m || [];
  const hPrecip = hourly.precipitation || [];
  const hDew = hourly.dew_point_2m || [];

  /* Index of the first hourly slot at/after the current timestamp, so
   * "next 24/72 hours" means from now, not from midnight. */
  let start = times.findIndex((t) => t >= c.time);
  if (start < 0) start = Math.max(0, times.length - 24);
  const slice = (arr, hours) => arr.slice(start, start + hours).map(num);

  const rh24 = slice(hRh, 24);
  const temp24 = slice(hTemp, 24);
  const precip24 = slice(hPrecip, 24);
  const dew24 = slice(hDew, 24);
  const precip72 = slice(hPrecip, 72);

  /* Leaf-wetness proxy: wet hour = RH >= 90%, or rain falling, or
   * dew-point spread <= 1.5 °C (dew forming on leaves). */
  let wetHours24 = 0;
  for (let i = 0; i < rh24.length; i++) {
    const rh = rh24[i];
    const spread =
      temp24[i] != null && dew24[i] != null ? temp24[i] - dew24[i] : null;
    if ((rh != null && rh >= 90) || (precip24[i] != null && precip24[i] > 0) ||
        (spread != null && spread <= 1.5)) {
      wetHours24++;
    }
  }

  const daily = json.daily || {};
  const days = (daily.time || []).map((date, i) => ({
    date,
    weatherCode: num(daily.weather_code?.[i]),
    condition: weatherCodeLabel(daily.weather_code?.[i]),
    tempMaxC: round1(num(daily.temperature_2m_max?.[i])),
    tempMinC: round1(num(daily.temperature_2m_min?.[i])),
    rainMm: round1(num(daily.precipitation_sum?.[i])),
    rainProbabilityMax: num(daily.precipitation_probability_max?.[i]),
    windMaxKmh: round1(num(daily.wind_speed_10m_max?.[i])),
    /* Daily mean humidity computed from the hourly series for that date
     * (Open-Meteo has no daily humidity variable). */
    humidityMean: (() => {
      const idx = times
        .map((t, j) => (t.startsWith(date) ? j : -1))
        .filter((j) => j >= 0);
      const m = mean(idx.map((j) => num(hRh[j])));
      return m == null ? null : Math.round(m);
    })(),
  }));

  return {
    location: { name: location.name, lat: location.lat, lon: location.lon },
    timezone: json.timezone || null,
    current: {
      time: c.time || null,
      tempC: round1(num(c.temperature_2m)),
      feelsLikeC: round1(num(c.apparent_temperature)),
      humidity: num(c.relative_humidity_2m),
      rainMm: round1(num(c.rain ?? c.precipitation)),
      windKmh: round1(num(c.wind_speed_10m)),
      weatherCode: num(c.weather_code),
      condition: weatherCodeLabel(c.weather_code),
      isDay: c.is_day === 1,
    },
    daily: days,
    leafWetness: {
      wetHoursNext24: wetHours24,
      proxyScore: rh24.length ? Math.round((wetHours24 / rh24.length) * 100) / 100 : null,
      note: "Proxy from humidity, rain and dew-point spread — not a leaf sensor reading.",
    },
    /* Aggregates the outbreak-risk model consumes. */
    aggregates: {
      humidityMean24: mean(rh24) == null ? null : Math.round(mean(rh24)),
      tempMean24: round1(mean(temp24)),
      rainNext24Mm: round1(sum(precip24)),
      rainNext72Mm: round1(sum(precip72)),
      wetHoursNext24: wetHours24,
    },
    attribution: "Weather data by Open-Meteo.com",
  };
}

function cacheKey({ lat, lon }) {
  return `${CACHE_PREFIX}${lat.toFixed(3)},${lon.toFixed(3)}`;
}
function readCache(location) {
  try {
    const raw = localStorage.getItem(cacheKey(location));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.fetchedAt !== "number" || !parsed.data) return null;
    return parsed;
  } catch {
    return null; // storage unavailable (private mode, quota, SSR)
  }
}
function writeCache(location, data) {
  try {
    localStorage.setItem(
      cacheKey(location),
      JSON.stringify({ fetchedAt: Date.now(), data })
    );
  } catch { /* cache is best-effort */ }
}

/* Fetch weather for a location.
 * Resolves to the normalised data plus:
 *   source: "live" | "cache" | "stale-cache"
 *   fetchedAt: epoch ms when the data was fetched from Open-Meteo
 *   stale: true when a refresh failed and old data is being shown
 *   error: refresh failure message (only with stale-cache)
 * Throws only when the fetch fails AND no cached copy exists. */
export async function fetchWeather(location, { force = false } = {}) {
  const coords = validateCoords(location?.lat, location?.lon);
  if (!coords) throw new Error("Invalid latitude/longitude for weather lookup.");
  const loc = { name: location.name || "Custom location", ...coords };

  const cached = typeof localStorage !== "undefined" ? readCache(loc) : null;
  if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached.data, source: "cache", fetchedAt: cached.fetchedAt, stale: false };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(buildOpenMeteoUrl(loc), { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) throw new Error(`Weather service answered HTTP ${res.status}.`);
    const json = await res.json();
    const data = normaliseOpenMeteo(json, loc);
    if (typeof localStorage !== "undefined") writeCache(loc, data);
    return { ...data, source: "live", fetchedAt: Date.now(), stale: false };
  } catch (err) {
    const message =
      err?.name === "AbortError"
        ? "Weather request timed out."
        : err?.message || "Weather could not be loaded.";
    if (cached) {
      return {
        ...cached.data,
        source: "stale-cache",
        fetchedAt: cached.fetchedAt,
        stale: true,
        error: message,
      };
    }
    throw new Error(
      `${message} No cached weather for ${loc.name} yet — check the connection and retry.`
    );
  }
}
