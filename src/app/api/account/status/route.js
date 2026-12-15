import { NextResponse } from "next/server";
import {
  getSupabaseServerClient,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

/* GET /api/account/status — is Supabase connected to this deployment?
 *
 * Reports configuration state only (booleans). Key values are never
 * returned. In demo mode the site runs on the on-device scan queue;
 * once NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY are set
 * (and the deployment rebuilt/redeployed, since NEXT_PUBLIC_ values are
 * inlined at build time) accounts and PostgreSQL history activate. */

export const dynamic = "force-dynamic";

export async function GET() {
  const serverClient = getSupabaseServerClient();
  return NextResponse.json({
    configured: isSupabaseConfigured,
    mode: isSupabaseConfigured ? "supabase" : "demo",
    serverClientReady: Boolean(serverClient),
    serviceRoleConfigured: isServiceRoleConfigured(),
    message: isSupabaseConfigured
      ? "Supabase is connected: sign-in/sign-up and PostgreSQL scan history are enabled."
      : "Demo mode — connect Supabase to enable accounts. Scans stay on this device.",
  });
}
