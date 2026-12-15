/* Supabase public configuration.
 *
 * Only the two NEXT_PUBLIC_ variables are read here, so this module is
 * safe to import from client components: Next.js inlines NEXT_PUBLIC_
 * values into the browser bundle, which is exactly what the Supabase
 * URL and anon (publishable) key are designed for. Row Level Security
 * in supabase/schema.sql is what protects the data behind the anon key.
 *
 * The service-role key is NEVER read here — it lives only in
 * src/lib/supabase/server.js, which must never be imported by client
 * code.
 *
 * Demo mode: when either variable is absent or malformed the app runs
 * exactly as it did before accounts existed (on-device scan queue,
 * no sign-in) and every auth surface shows an honest demo-mode notice.
 * Nothing here invents a session, user or connection. */

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";

function validSupabaseUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const SUPABASE_URL = validSupabaseUrl(rawUrl) ? rawUrl.replace(/\/+$/, "") : "";
export const SUPABASE_ANON_KEY = rawAnonKey.length >= 10 ? rawAnonKey : "";

/** True only when both public variables are present and well-formed. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Shown wherever sign-in would appear while keys are not connected. */
export const DEMO_MODE_NOTICE =
  "Demo mode — connect Supabase to enable accounts";
export const DEMO_MODE_DETAIL =
  "Demo mode — connect Supabase to enable accounts. Sign-in, sign-up and " +
  "cloud scan history are built and ready, but no Supabase project is " +
  "connected to this deployment yet, so scans stay on this device only. " +
  "No account or session is being faked.";
