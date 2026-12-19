/* Email report dispatch: POST /api/automation/email
 *
 * Sends a crop-health report email through Resend — but only when the
 * server is actually configured. Without RESEND_API_KEY and EMAIL_FROM
 * in the environment this route returns an honest 501
 * "email_not_configured"; it never pretends an email was sent. The
 * dashboard then offers the download / mailto fallbacks instead.
 *
 * Environment (set in Vercel project settings, never in code):
 *   RESEND_API_KEY  Resend API key (re_...)
 *   EMAIL_FROM      Verified sender, e.g. "Crop Health <reports@yourdomain>"
 *                   (the domain must be verified in Resend, or use
 *                   Resend's onboarding sender for testing)
 *
 * Request  { to, subject, html, text? }
 * Responses
 *   200 { ok: true, id }                     — Resend accepted it
 *   400 { ok: false, error, message }        — validation failed
 *   413 { ok: false, error, message }        — report too large
 *   501 { ok: false, error: "email_not_configured", missing: [...] }
 *   502 { ok: false, error, upstreamStatus?, message }
 *       — Resend answered with an error, or could not be reached.
 *
 * GET returns { configured, missing } without sending anything and
 * without revealing key values.
 */

import { NextResponse } from "next/server";
import { requireUser } from "@/lib/requireAuth";
import { rateLimit, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 160 * 1024;
const MAX_HTML_BYTES = 100 * 1024;
const MAX_SUBJECT_LENGTH = 200;
const TIMEOUT_MS = 10000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(status, error, message, extra = {}) {
  return NextResponse.json({ ok: false, error, message, ...extra }, { status });
}

function missingEnv() {
  const missing = [];
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.EMAIL_FROM) missing.push("EMAIL_FROM");
  return missing;
}

export async function GET() {
  const missing = missingEnv();
  return NextResponse.json({
    mode: "configurable",
    note: "Configurable channel: needs RESEND_API_KEY + EMAIL_FROM; until then no email is sent (501) and download/mailto fallbacks apply.",
    configured: missing.length === 0,
    missing,
  });
}

export async function POST(request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ ok: false, error: "unauthorized", message: "Sign in required." }, { status: 401 });
  /* Strict per-IP rate limit (5/min): this endpoint can send mail when
   * configured, so it is throttled harder than chat/diagnose. Sign-in
   * is not required so the demo flow keeps working; validation, size
   * caps and the honest not-configured 501 remain in force. */
  const rl = rateLimit(request, "email", { limit: 5, windowMs: 60_000 });
  if (rl.limited) return tooManyRequests(rl.retryAfterSec, "Too many email requests — please wait a minute.");
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) {
    return fail(413, "body_too_large", "Request body exceeds the 160 KB limit.");
  }
  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return fail(413, "body_too_large", "Request body exceeds the 160 KB limit.");
    }
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Request body must be JSON.");
  }

  const { to, subject, html, text } = body || {};
  if (typeof to !== "string" || to.length > 254 || !EMAIL_RE.test(to)) {
    return fail(400, "bad_recipient", "Recipient must be a valid email address.");
  }
  if (typeof subject !== "string" || subject.trim().length === 0 ||
      subject.length > MAX_SUBJECT_LENGTH) {
    return fail(400, "bad_subject", "Subject is required (max 200 characters).");
  }
  if (typeof html !== "string" || html.trim().length === 0) {
    return fail(400, "bad_html", "HTML report body is required.");
  }
  if (html.length > MAX_HTML_BYTES) {
    return fail(413, "html_too_large", "HTML report exceeds the 100 KB limit.");
  }
  if (text != null && (typeof text !== "string" || text.length > MAX_HTML_BYTES)) {
    return fail(400, "bad_text", "Plain-text body must be a string of at most 100 KB.");
  }

  const missing = missingEnv();
  if (missing.length > 0) {
    return fail(
      501,
      "email_not_configured",
      `Server email is not configured yet (missing ${missing.join(" and ")}). ` +
        "No email was sent — download the report or use your mail app instead.",
      { missing }
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject: subject.trim(),
        html,
        ...(text ? { text } : {}),
      }),
      signal: controller.signal,
    });
    const upstream = await res.json().catch(() => null);
    if (res.ok && upstream?.id) {
      return NextResponse.json({
        ok: true,
        id: upstream.id,
        message: `Report email accepted by Resend for ${to}.`,
      });
    }
    return fail(
      502,
      "email_provider_error",
      `Resend answered HTTP ${res.status} — the email was NOT sent.` +
        (upstream?.message ? ` Provider said: ${String(upstream.message).slice(0, 200)}` : ""),
      { upstreamStatus: res.status }
    );
  } catch (err) {
    const timedOut = err?.name === "AbortError";
    return fail(
      502,
      timedOut ? "email_timeout" : "email_unreachable",
      timedOut
        ? "Resend did not answer in time — the email was NOT sent."
        : "Resend could not be reached — the email was NOT sent."
    );
  } finally {
    clearTimeout(timer);
  }
}
