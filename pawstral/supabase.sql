-- Ejecutar una sola vez en SQL Editor de un proyecto Supabase propio.
-- Primero crea los usuarios de Rexus y Daikeru en Authentication > Users.
create table if not exists public.pawstral_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.pawstral_contributions (
  person text not null check (person in ('rexus','daikeru')),
  month smallint not null check (month between 0 and 8),
  checked boolean not null default false,
  primary key (person, month)
);
alter table public.pawstral_members enable row level security;
alter table public.pawstral_contributions enable row level security;
revoke all on public.pawstral_members from anon, authenticated;
revoke all on public.pawstral_contributions from anon, authenticated;
grant select on public.pawstral_members to authenticated;
grant select, insert, update on public.pawstral_contributions to authenticated;
drop policy if exists "members see own membership" on public.pawstral_members;
create policy "members see own membership" on public.pawstral_members for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "members access contributions" on public.pawstral_contributions;
create policy "members access contributions" on public.pawstral_contributions
for all to authenticated
using (exists (select 1 from public.pawstral_members m where m.user_id = (select auth.uid())))
with check (exists (select 1 from public.pawstral_members m where m.user_id = (select auth.uid())));
-- IMPORTANTE: autoriza únicamente los dos UUID de Authentication > Users.
-- Sustituye los UUID de ejemplo en las dos líneas y descoméntalas:
insert into public.pawstral_members(user_id) values ('fa17f987-b9e8-43ea-b11e-9e67b4cf35a2'), ('8b0ca0a5-8925-465f-8de6-112ed327c93a') on conflict do nothing;
