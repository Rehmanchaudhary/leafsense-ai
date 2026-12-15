-- =====================================================================
-- Intelligent Crop Health & Robotic Scouting Platform
-- Supabase PostgreSQL schema: authentication profiles, farmer fields,
-- leaf scans, treatment records and alerts — with Row Level Security.
--
-- HOW TO RUN: Supabase dashboard -> SQL Editor -> New query -> paste
-- this whole file -> Run. Safe to re-run: tables use
-- "create table if not exists", policies/triggers are dropped before
-- being recreated, and no data is deleted.
--
-- SECURITY MODEL
--   * Every table has Row Level Security ENABLED.
--   * Policies allow a signed-in user to select/insert/update/delete
--     ONLY their own rows (user_id = auth.uid()).
--   * The anon (publishable) key in the browser is therefore safe:
--     without a signed-in session it can read/write nothing here.
--   * The service-role key bypasses RLS — keep it secret, server-side
--     only, never commit or share it. This app does not need it for
--     normal sign-in or scan sync.
--
-- SCAN FIELD MAPPING (on-device queue -> this table)
--   The browser queue (localStorage "scanQueue", written by /scan) is
--   the offline source of truth. Its item fields map 1:1 to
--   public.scans columns:
--     clientId             -> client_id            (dedupe/sync key)
--     name                 -> name                 (photo file name)
--     at                   -> scanned_at           (ISO timestamp)
--     greenCoverage        -> green_coverage       (% green leaf)
--     discolouredCoverage  -> discoloured_coverage (% yellow/brown,
--                                                   severity SIGNAL only)
--     brightness           -> brightness           (0-255 quality signal)
--     status               -> status               (queue/sync state)
--     diagnosis.label      -> diagnosis_label      (null = no accepted
--                                                   diagnosis, never guessed)
--     diagnosis.confidence -> diagnosis_confidence (0-1, null with label)
--     outcome              -> outcome              (done|rejected|blocked|...)
--     modelVersion         -> model_version
--   Sync upserts on unique (user_id, client_id), so reconnect/sign-in
--   re-syncs never create duplicate rows.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles: one row per auth user (created by trigger on sign-up,
-- and upserted by the app on sign-in as a fallback)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'ur-roman')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Farmer profile, 1:1 with auth.users. RLS: owner only.';

-- ---------------------------------------------------------------------
-- fields: a farmer's plots (crop, land size for dosage-by-land-size
-- guidance later, optional location)
-- ---------------------------------------------------------------------
create table if not exists public.fields (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  crop text,
  land_size_acres numeric check (land_size_acres is null or land_size_acres > 0),
  location text,
  latitude numeric check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude numeric check (longitude is null or (longitude >= -180 and longitude <= 180)),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.fields is
  'Per-farmer fields/plots. RLS: owner only.';

create index if not exists fields_user_id_idx
  on public.fields (user_id, created_at);

-- ---------------------------------------------------------------------
-- scans: leaf-scan history synced from the on-device queue.
-- diagnosis_label/confidence are BOTH null when the model rejected
-- the photo (low confidence / poor quality) — a diagnosis is never
-- invented to fill the row.
-- ---------------------------------------------------------------------
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  field_id uuid references public.fields (id) on delete set null,
  client_id text not null,
  name text not null default 'Leaf scan',
  scanned_at timestamptz not null,
  green_coverage integer
    check (green_coverage is null or (green_coverage >= 0 and green_coverage <= 100)),
  discoloured_coverage integer
    check (discoloured_coverage is null or (discoloured_coverage >= 0 and discoloured_coverage <= 100)),
  brightness integer
    check (brightness is null or (brightness >= 0 and brightness <= 255)),
  status text not null default 'queued-offline',
  outcome text,
  diagnosis_label text,
  diagnosis_confidence numeric(5, 4)
    check (diagnosis_confidence is null or (diagnosis_confidence >= 0 and diagnosis_confidence <= 1)),
  model_version text,
  image_path text,
  source text not null default 'device-queue',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scans_client_unique unique (user_id, client_id),
  constraint scans_diagnosis_pair check (
    (diagnosis_label is null and diagnosis_confidence is null)
    or (diagnosis_label is not null and diagnosis_confidence is not null)
  )
);

comment on table public.scans is
  'Leaf scan history synced from the on-device queue. Null diagnosis = rejected/needs review, never guessed. image_path reserved for future Supabase Storage photos (null today). RLS: owner only.';
comment on column public.scans.discoloured_coverage is
  'Yellow/brown discolouration share of the photo (%). Severity SIGNAL only, not a clinical severity grade.';
comment on column public.scans.client_id is
  'Stable id generated on the device when the scan was queued; sync upserts on (user_id, client_id).';

create index if not exists scans_user_scanned_idx
  on public.scans (user_id, scanned_at desc);
create index if not exists scans_user_diagnosis_idx
  on public.scans (user_id, diagnosis_label);
create index if not exists scans_field_idx
  on public.scans (field_id);

-- ---------------------------------------------------------------------
-- scan_treatments: treatment actions/guidance recorded against a scan.
-- guidance_source records where advice came from (verified knowledge
-- base by default); chemical dosage is never stored as invented text —
-- it follows the registered product label / expert advice.
-- ---------------------------------------------------------------------
create table if not exists public.scan_treatments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  scan_id uuid not null references public.scans (id) on delete cascade,
  guidance_source text not null default 'verified-kb',
  action_taken text,
  notes text,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.scan_treatments is
  'Treatment record per scan. RLS: owner only, and the scan must belong to the same user.';

create index if not exists scan_treatments_user_idx
  on public.scan_treatments (user_id, created_at desc);
create index if not exists scan_treatments_scan_idx
  on public.scan_treatments (scan_id);

-- ---------------------------------------------------------------------
-- alerts: outbreak/disease/risk alerts for a farmer, optionally tied
-- to the scan/field that triggered them. Channel delivery (n8n,
-- email, WhatsApp) is recorded honestly in status: an alert is only
-- 'sent' after the channel confirms; failures stay 'failed'.
-- ---------------------------------------------------------------------
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  scan_id uuid references public.scans (id) on delete set null,
  field_id uuid references public.fields (id) on delete set null,
  alert_type text not null default 'disease'
    check (alert_type in ('disease', 'outbreak', 'risk', 'system')),
  severity text not null default 'moderate'
    check (severity in ('low', 'moderate', 'high')),
  title text not null check (char_length(trim(title)) > 0),
  message text,
  channel text not null default 'in-app'
    check (channel in ('in-app', 'email', 'whatsapp', 'webhook')),
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'dismissed')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.alerts is
  'Farmer alerts with honest delivery status. RLS: owner only.';

create index if not exists alerts_user_created_idx
  on public.alerts (user_id, created_at desc);
create index if not exists alerts_user_status_idx
  on public.alerts (user_id, status);

-- ---------------------------------------------------------------------
-- updated_at triggers (drop-then-create keeps re-runs safe)
-- ---------------------------------------------------------------------
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists fields_set_updated_at on public.fields;
create trigger fields_set_updated_at
  before update on public.fields
  for each row execute function public.set_updated_at();

drop trigger if exists scans_set_updated_at on public.scans;
create trigger scans_set_updated_at
  before update on public.scans
  for each row execute function public.set_updated_at();

drop trigger if exists scan_treatments_set_updated_at on public.scan_treatments;
create trigger scan_treatments_set_updated_at
  before update on public.scan_treatments
  for each row execute function public.set_updated_at();

drop trigger if exists alerts_set_updated_at on public.alerts;
create trigger alerts_set_updated_at
  before update on public.alerts
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Auto-create a profile row when a user signs up
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Row Level Security: enable everywhere, owner-only policies.
-- (drop policy if exists -> create policy keeps re-runs safe)
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.fields enable row level security;
alter table public.scans enable row level security;
alter table public.scan_treatments enable row level security;
alter table public.alerts enable row level security;

-- profiles (id is the user id)
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (auth.uid() = id);

-- fields
drop policy if exists "fields_select_own" on public.fields;
create policy "fields_select_own" on public.fields
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "fields_insert_own" on public.fields;
create policy "fields_insert_own" on public.fields
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "fields_update_own" on public.fields;
create policy "fields_update_own" on public.fields
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fields_delete_own" on public.fields;
create policy "fields_delete_own" on public.fields
  for delete to authenticated using (auth.uid() = user_id);

-- scans (field_id, when set, must be the same user's field)
drop policy if exists "scans_select_own" on public.scans;
create policy "scans_select_own" on public.scans
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "scans_insert_own" on public.scans;
create policy "scans_insert_own" on public.scans
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields f
        where f.id = field_id and f.user_id = auth.uid()
      )
    )
  );

drop policy if exists "scans_update_own" on public.scans;
create policy "scans_update_own" on public.scans
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      field_id is null
      or exists (
        select 1 from public.fields f
        where f.id = field_id and f.user_id = auth.uid()
      )
    )
  );

drop policy if exists "scans_delete_own" on public.scans;
create policy "scans_delete_own" on public.scans
  for delete to authenticated using (auth.uid() = user_id);

-- scan_treatments (scan must belong to the same user)
drop policy if exists "scan_treatments_select_own" on public.scan_treatments;
create policy "scan_treatments_select_own" on public.scan_treatments
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "scan_treatments_insert_own" on public.scan_treatments;
create policy "scan_treatments_insert_own" on public.scan_treatments
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.scans s
      where s.id = scan_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "scan_treatments_update_own" on public.scan_treatments;
create policy "scan_treatments_update_own" on public.scan_treatments
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.scans s
      where s.id = scan_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "scan_treatments_delete_own" on public.scan_treatments;
create policy "scan_treatments_delete_own" on public.scan_treatments
  for delete to authenticated using (auth.uid() = user_id);

-- alerts (linked scan/field, when set, must belong to the same user)
drop policy if exists "alerts_select_own" on public.alerts;
create policy "alerts_select_own" on public.alerts
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "alerts_insert_own" on public.alerts;
create policy "alerts_insert_own" on public.alerts
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and (
      scan_id is null
      or exists (
        select 1 from public.scans s
        where s.id = scan_id and s.user_id = auth.uid()
      )
    )
    and (
      field_id is null
      or exists (
        select 1 from public.fields f
        where f.id = field_id and f.user_id = auth.uid()
      )
    )
  );

drop policy if exists "alerts_update_own" on public.alerts;
create policy "alerts_update_own" on public.alerts
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (
      scan_id is null
      or exists (
        select 1 from public.scans s
        where s.id = scan_id and s.user_id = auth.uid()
      )
    )
    and (
      field_id is null
      or exists (
        select 1 from public.fields f
        where f.id = field_id and f.user_id = auth.uid()
      )
    )
  );

drop policy if exists "alerts_delete_own" on public.alerts;
create policy "alerts_delete_own" on public.alerts
  for delete to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- Grants: signed-in users get table access (RLS above restricts rows);
-- the anon role gets nothing on these tables. service_role keeps its
-- default full access for trusted server jobs only.
-- ---------------------------------------------------------------------
revoke all on public.profiles, public.fields, public.scans,
  public.scan_treatments, public.alerts from anon;

grant select, insert, update, delete
  on public.profiles, public.fields, public.scans,
     public.scan_treatments, public.alerts
  to authenticated;

-- Done. Verify in Table Editor: profiles, fields, scans,
-- scan_treatments, alerts — each with RLS enabled (shield icon).
