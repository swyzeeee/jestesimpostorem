-- Rozgrywka. Uruchom w SQL Editor PO supabase-setup.sql.
alter table public.rooms   add column if not exists game jsonb;
alter table public.players add column if not exists vote text;

create table if not exists public.roles (
  room     text not null references public.rooms(code) on delete cascade,
  round    text not null,
  uid      uuid not null,
  impostor boolean not null,
  text     text not null,
  primary key (room, round, uid)
);
alter table public.roles enable row level security;
grant select, insert on public.roles to authenticated;

drop policy if exists roles_select on public.roles;
drop policy if exists roles_insert on public.roles;
-- każdy widzi tylko swoją kartę, rozdaje gospodarz
create policy roles_select on public.roles for select to authenticated using (uid = auth.uid());
create policy roles_insert on public.roles for insert to authenticated with check (
  exists (select 1 from public.rooms r where r.code = room and r.owner = auth.uid())
);
