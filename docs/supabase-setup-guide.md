# Supabase Setup Guide — Accounts + PostgreSQL Database
## Crop Health & Robotic Scouting Platform

**Status right now:** Authentication (sign in / sign up) and the PostgreSQL
database are **code-complete** in the app. They activate the moment you
connect your own free Supabase project using the steps below. Until then the
live site runs in honest **demo mode** ("Demo mode — connect Supabase to
enable accounts") and scans stay on the device only. Nothing is faked.

**Total time:** about 10–15 minutes. **Cost:** free tier is enough.

What you will connect:

- **Supabase Auth** — email + password sign up / sign in
- **Supabase PostgreSQL** — tables `profiles`, `fields`, `scans`,
  `scan_treatments`, `alerts`, each protected by Row Level Security (RLS) so
  a farmer can only ever read/write their own rows
- **Scan sync** — queued on-device scans upload to your account on sign-in /
  reconnect; dashboard and reports then show account + device history merged

---

## Step 1 — Create a free Supabase project

1. Go to **https://supabase.com** and click **Start your project** (top right).
2. Sign in with GitHub or email.
3. Click **New project**.
4. Fill in:
   - **Name:** `crop-health` (any name is fine)
   - **Database Password:** click **Generate a password**, then **copy it and
     save it somewhere safe** (password manager / private note). You rarely
     need it, but losing it is a headache. Never share it or commit it.
   - **Region:** choose the closest, e.g. **South Asia (Mumbai)** if offered,
     otherwise **Southeast Asia (Singapore)**.
   - **Pricing Plan:** **Free**.
5. Click **Create new project** and wait 1–2 minutes while it provisions.

## Step 2 — Create the database tables (run schema.sql)

1. In your Supabase project, open **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open the file `supabase/schema.sql` from this project, copy **the
   whole file**, and paste it into the editor.
4. Click **Run** (bottom right).
5. You should see **Success. No rows returned**. The script is safe to re-run
   later — it never deletes data.
6. Verify: open **Table Editor** in the left sidebar. You should see five
   tables: `profiles`, `fields`, `scans`, `scan_treatments`, `alerts`, each
   with RLS enabled.

## Step 3 — Copy your Project URL and anon key

1. In Supabase, go to **Settings** (gear icon, bottom of left sidebar) →
   **API** (in newer dashboards: **Settings → API Keys** / **Data API**).
2. Copy these two values:
   - **Project URL** — looks like `https://abcdefghijkl.supabase.co`
   - **anon public** key (also labelled *publishable* key) — a long token
     starting with `eyJ...`
3. **Do NOT copy the `service_role` key anywhere public.** See the security
   note below — you do not need it for this app to work.

## Step 4 — Add the keys to Vercel

1. Go to **https://vercel.com**, open this project.
2. Open **Settings → Environment Variables**.
3. Add these two variables (Environment: **Production** — tick Preview too if
   you want preview deployments to have accounts):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL from Step 3 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon public key from Step 3 |

4. Click **Save** for each.
5. **Redeploy** (required — `NEXT_PUBLIC_` values are baked in at build time,
   so old deployments will not see the new keys): go to **Deployments** →
   latest deployment → **⋯** menu → **Redeploy** → confirm.
6. Wait for the deployment to finish, then open
   https://crop-health-preview-rehmanchaudhary.vercel.app/

> Optional third variable: `SUPABASE_SERVICE_ROLE_KEY`. **Leave it unset.**
> The app does not need it for sign-in or scan sync. Only add it (server-side
> in Vercel, never in code/GitHub) if a future trusted server job needs it.

## Step 5 — Set the auth redirect URLs (important for email confirmation)

1. In Supabase, go to **Authentication → URL Configuration**.
2. Set **Site URL** to:
   `https://crop-health-preview-rehmanchaudhary.vercel.app`
3. Under **Redirect URLs**, add:
   - `https://crop-health-preview-rehmanchaudhary.vercel.app/auth`
   - `http://localhost:3000/auth` (for local testing)
4. Click **Save**.

## Step 6 — Test sign up / sign in

1. Open the live site. The nav should now show **Sign in** *without* the
   amber **Demo** pill. (Still seeing Demo? The redeploy in Step 4 did not
   pick up the keys — check the variable names for typos and redeploy again.)
2. Click **Sign in → Sign up**, enter your name, email and a password
   (minimum 6 characters), and click **Create account**.
3. Two possible outcomes, both normal:
   - **Signed in immediately** → you land on the dashboard with your email in
     the nav. (Email confirmation is off in your project.)
   - **"Check your email"** message → open the confirmation email, click the
     link, then sign in on the site. To skip confirmation during development:
     Supabase → **Authentication → Sign In / Providers → Email** → turn
     **Confirm email** off. (Turn it back on for real farmers.)
4. Test scan sync: go to **Leaf Scan**, scan a leaf, click
   **Save scan to my account** — it should say **Synced to your account**.
   Then check **Dashboard** (history + sync status), **Reports** (your real
   report), and Supabase **Table Editor → scans** (your row is there).
5. Test offline queue: turn Wi-Fi off, queue a scan (it stays on the device,
   honestly labelled), turn Wi-Fi back on — it syncs automatically. Signing
   out and back in also triggers sync.
6. Add a field on the dashboard (**My fields**) and confirm it appears in
   Supabase **Table Editor → fields**.

Quick check anytime: open `/api/account/status` on the site — it reports
`{"configured":true,"mode":"supabase",...}` when connected, and demo mode
otherwise. It never exposes key values.

## Local development (optional)

Copy `.env.example` to `.env.local`, fill in the same two
`NEXT_PUBLIC_` values, then run `npm run dev`. `.env.local` is git-ignored —
never commit it.

---

## ⚠️ Free-tier pause

Supabase **free projects pause after about 1 week of inactivity**. A paused
project makes sign-in and cloud sync fail (the app stays honest: scans queue
on the device and sync later, and leaf diagnosis keeps working on-device).

**Before a presentation or field visit:**

1. A day or two before, open your Supabase dashboard — if the project shows
   **Paused**, click **Restore / Resume** and wait a few minutes.
2. Open the live site, sign in, and save one test scan to confirm sync works.
3. Keep the project awake by opening the site / signing in every few days
   regularly.

## 🔐 Security notes (read once, remember forever)

- **Anon / publishable key = safe in the browser.** It only identifies your
  project. Row Level Security policies in `schema.sql` restrict every table
  to the signed-in user's own rows, so the anon key alone cannot read
  anyone's data. This is the standard Supabase design.
- **`service_role` key = master key. SECRET.** It bypasses all Row Level
  Security. Never share it, never paste it in chat/screenshots, never commit
  it to GitHub, never put it in frontend code. This app reads it only in
  server code (`src/lib/supabase/server.js`) and does not need it at all
  right now — safest is to leave it unset everywhere.
- **Database password** (Step 1): keep it private the same way.
- If a secret ever leaks: Supabase → **Settings → API** → rotate/reset the
  keys, then update Vercel and redeploy.

## Troubleshooting

| Problem | Fix |
|---|---|
| Nav still shows **Demo** pill after adding keys | Variable name typo, or deployment not redeployed after adding keys. `NEXT_PUBLIC_` values need a fresh build. |
| Sign-up says check email, no email arrives | Check spam; confirm Site URL/Redirect URLs (Step 5); or turn **Confirm email** off for development (Step 6). |
| Sign-in fails with network error before demo | Project may be paused (free tier). Restore it in the Supabase dashboard. |
| Scans show "sync failed — queued on device" | Connection problem or paused project. Scans are safe on the device and sync on reconnect/sign-in; use **Sync scans now** on the dashboard to retry. |
| `relation "public.scans" does not exist` | `schema.sql` was not run in this project — repeat Step 2. |
