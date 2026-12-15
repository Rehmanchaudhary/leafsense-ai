/* Automation webhook dispatch: POST /api/automation/webhook
 *
 * Sends a signed JSON event to a farmer-configured automation endpoint
 * (typically an n8n webhook). The browser never calls the endpoint
 * directly; this route validates the target and reports the upstream
 * result honestly — the UI only says "delivered" when the upstream
 * actually answered 2xx.
 *
 * Request  { url, event, payload, secret? }
 *   event: "test_alert" | "outbreak_alert" | "scan_completed"
 *          | "expert_review_requested"
 *   payload: JSON object, max 16 KB serialised
 *   secret: optional shared secret; when present it is sent as
 *           X-Webhook-Secret and used to HMAC-SHA256-sign the body
 *           (X-Signature: sha256=<hex>) so n8n can verify the sender.
 *           The secret is never logged or echoed back.
 *
 * Responses
 *   200 { ok: true,  upstreamStatus, latencyMs, upstreamBodyPreview }
 *   200 { ok: false, upstreamStatus, latencyMs, upstreamBodyPreview }
 *       — upstream answered, but not 2xx; ok:false is the honest result.
 *   400 { ok: false, error, message } — validation failed, nothing sent.
 *   413 { ok: false, error, message } — body/payload too large.
 *   502 { ok: false, error, message } — network error or timeout.
 *
 * SSRF safety
 *   - https only, except http://localhost / http://127.0.0.1 when
 *     NODE_ENV === "development" (local n8n / mock testing).
 *   - Literal private/reserved IPs and *.local / localhost hostnames
 *     are blocked; URLs with embedded credentials are rejected.
 *   - Hostnames are DNS-resolved and blocked if any answer is a
 *     private/reserved address. Residual risk: DNS answers can change
 *     between check and connect (rebinding/TOCTOU) — full protection
 *     would need connection pinning, noted as a known limitation.
 *   - 8 s timeout, response preview capped at 500 chars.
 *
 * GET returns { ready, devLocalhostAllowed } without sending anything.
 */

import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_EVENTS = new Set([
  "test_alert",
  "outbreak_alert",
  "scan_completed",
  "expert_review_requested",
]);
const MAX_BODY_BYTES = 32 * 1024;
const MAX_PAYLOAD_BYTES = 16 * 1024;
const MAX_URL_LENGTH = 2048;
const MAX_SECRET_LENGTH = 200;
const TIMEOUT_MS = 8000;

function fail(status, error, message) {
  return NextResponse.json({ ok: false, error, message }, { status });
}

/* True for IPv4/IPv6 literals in private, loopback, link-local or
 * otherwise reserved ranges that a webhook must never reach. */
function isPrivateIp(host) {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "::1" || h === "::") return true;
  if (/^fe[89ab]/.test(h)) return true; // fe80::/10 link-local
  if (/^f[cd]/.test(h)) return true; // fc00::/7 unique-local
  if (h.startsWith("::ffff:")) return isPrivateIp(h.slice(7)); // v4-mapped
  const parts = h.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p))) return false;
  const [a, b] = parts.map(Number);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  if (a >= 224) return true; // multicast + reserved
  return false;
}

function isIpLiteral(host) {
  const h = host.replace(/^\[|\]$/g, "");
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":");
}

async function validateWebhookUrl(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
    return { error: "Webhook URL is missing or too long." };
  }
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return { error: "Webhook URL is not a valid URL." };
  }
  if (url.username || url.password) {
    return { error: "Webhook URL must not contain embedded credentials." };
  }
  const host = url.hostname.toLowerCase();
  const devMode = process.env.NODE_ENV === "development";
  const isLocalhost = host === "localhost" || host === "127.0.0.1" || host === "::1";

  if (url.protocol === "http:") {
    if (!(devMode && isLocalhost)) {
      return {
        error: devMode
          ? "Only https webhook URLs are allowed (http is permitted for localhost in development only)."
          : "Only https webhook URLs are allowed.",
      };
    }
  } else if (url.protocol !== "https:") {
    return { error: "Only https webhook URLs are allowed." };
  }

  if (isLocalhost) {
    /* Development-only escape hatch for a local n8n / mock server.
     * In production localhost is always blocked. */
    if (devMode && url.protocol === "http:") return { url };
    return { error: "Webhook URL points at localhost, which is blocked." };
  }
  if (host.endsWith(".local") || host.endsWith(".internal")) {
    return { error: "Webhook URL points at an internal hostname, which is blocked." };
  }
  if (isIpLiteral(host)) {
    if (isPrivateIp(host) && !(devMode && isLocalhost)) {
      return { error: "Webhook URL points at a private/reserved IP address, which is blocked." };
    }
    return { url };
  }
  /* Hostname: resolve and block private answers. A lookup failure is
   * not treated as safe or unsafe — the fetch below will fail honestly
   * if the name truly does not resolve. */
  try {
    const answers = await Promise.race([
      lookup(host, { all: true }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("dns timeout")), 3000)),
    ]);
    if (answers.some((a) => isPrivateIp(a.address))) {
      return { error: "Webhook hostname resolves to a private/reserved IP address, which is blocked." };
    }
  } catch { /* fall through; fetch reports the real outcome */ }
  return { url };
}

export async function GET() {
  return NextResponse.json({
    ready: true,
    devLocalhostAllowed: process.env.NODE_ENV === "development",
    events: [...ALLOWED_EVENTS],
  });
}

export async function POST(request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) {
    return fail(413, "body_too_large", "Request body exceeds the 32 KB limit.");
  }
  let raw;
  try {
    raw = await request.text();
  } catch {
    return fail(400, "bad_request", "Request body could not be read.");
  }
  if (raw.length > MAX_BODY_BYTES) {
    return fail(413, "body_too_large", "Request body exceeds the 32 KB limit.");
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Request body must be JSON.");
  }

  const { url: rawUrl, event, payload, secret } = body || {};
  if (!ALLOWED_EVENTS.has(event)) {
    return fail(400, "bad_event", `Event must be one of: ${[...ALLOWED_EVENTS].join(", ")}.`);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return fail(400, "bad_payload", "Payload must be a JSON object.");
  }
  if (JSON.stringify(payload).length > MAX_PAYLOAD_BYTES) {
    return fail(413, "payload_too_large", "Payload exceeds the 16 KB limit.");
  }
  if (secret != null && (typeof secret !== "string" || secret.length > MAX_SECRET_LENGTH)) {
    return fail(400, "bad_secret", "Secret must be a string of at most 200 characters.");
  }

  const checked = await validateWebhookUrl(rawUrl);
  if (checked.error) return fail(400, "bad_url", checked.error);
  const target = checked.url;

  const envelope = {
    event,
    sentAt: new Date().toISOString(),
    source: "crop-health-dashboard",
    data: payload,
  };
  const envelopeJson = JSON.stringify(envelope);
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": "crop-health-automation/1.0",
    "X-Event": event,
  };
  if (secret) {
    headers["X-Webhook-Secret"] = secret;
    headers["X-Signature"] =
      "sha256=" + createHmac("sha256", secret).update(envelopeJson).digest("hex");
  }

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(target, {
      method: "POST",
      headers,
      body: envelopeJson,
      signal: controller.signal,
      redirect: "manual", // never follow a redirect into an unchecked target
    });
    const preview = (await res.text().catch(() => "")).slice(0, 500);
    return NextResponse.json({
      ok: res.status >= 200 && res.status < 300,
      event,
      upstreamStatus: res.status,
      latencyMs: Date.now() - started,
      upstreamBodyPreview: preview,
      message:
        res.status >= 200 && res.status < 300
          ? `Webhook endpoint accepted the ${event} event (HTTP ${res.status}).`
          : `Webhook endpoint answered HTTP ${res.status} — the event was NOT accepted.`,
    });
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    return fail(
      502,
      timedOut ? "upstream_timeout" : "upstream_unreachable",
      timedOut
        ? `Webhook endpoint did not answer within ${TIMEOUT_MS / 1000} s — nothing was delivered.`
        : "Webhook endpoint could not be reached — nothing was delivered."
    );
  } finally {
    clearTimeout(timer);
  }
}
