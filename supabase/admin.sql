-- LeafSense admin role + admin read policies (idempotent)
alter table public.profiles add column if not exists role text not null default 'farmer'
  check (role in ('farmer','admin'));
create or replace function public.is_admin() returns boolean
language sql security definer stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
do $$
declare t text;
begin
  foreach t in array array['profiles','scans','fields','alerts','scan_treatments'] loop
    execute format('drop policy if exists "admin read all" on public.%I', t);
    execute format('create policy "admin read all" on public.%I for select using (public.is_admin())', t);
  end loop;
end $$;
-- Promote the owner account once it exists:
update public.profiles set role='admin' where email='rehmanchaudhary1975@gmail.com';
