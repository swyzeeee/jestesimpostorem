-- Jesteś Impostorem! Wklej całość w Supabase: SQL Editor -> New query -> Run.
-- Skrypt można uruchomić ponownie.

create table if not exists public.rooms (
  code       text primary key check (char_length(code) = 5),
  owner      uuid not null,
  host       text not null check (char_length(host) between 1 and 14),
  max        int  not null check (max between 3 and 12),
  imp        int  not null check (imp in (1, 2)),
  salt       text not null check (char_length(salt) <= 12),
  hash       text not null default '' check (char_length(hash) <= 64),
  count      int  not null check (count between 1 and 12),
  "lastJoin" bigint not null,
  seen       bigint not null,
  touched    timestamptz not null default now()
);

create table if not exists public.players (
  room   text not null references public.rooms(code) on delete cascade,
  uid    uuid not null,
  nick   text not null check (char_length(nick) between 1 and 14),
  joined bigint not null,
  seen   bigint not null,
  primary key (room, uid)
);

alter table public.rooms   enable row level security;
alter table public.players enable row level security;

grant select, insert, update, delete on public.rooms, public.players to authenticated;

drop policy if exists rooms_select on public.rooms;
drop policy if exists rooms_insert on public.rooms;
drop policy if exists rooms_update on public.rooms;
drop policy if exists rooms_delete on public.rooms;
drop policy if exists players_select on public.players;
drop policy if exists players_insert on public.players;
drop policy if exists players_update on public.players;
drop policy if exists players_delete on public.players;

create policy rooms_select on public.rooms for select to authenticated using (true);
create policy rooms_insert on public.rooms for insert to authenticated with check (owner = auth.uid());
create policy rooms_update on public.rooms for update to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
-- pokój usuwa gospodarz albo ktokolwiek, gdy pokój wygasł
create policy rooms_delete on public.rooms for delete to authenticated using (
  owner = auth.uid()
  or extract(epoch from now()) * 1000 > "lastJoin" + (case when count >= 3 then 270000 else 870000 end)
);

create policy players_select on public.players for select to authenticated using (true);
create policy players_insert on public.players for insert to authenticated with check (uid = auth.uid());
create policy players_update on public.players for update to authenticated
  using (uid = auth.uid()) with check (uid = auth.uid());
create policy players_delete on public.players for delete to authenticated using (
  uid = auth.uid()
  or exists (select 1 from public.rooms r where r.code = room and r.owner = auth.uid())
);

-- sprzątanie porzuconych pokoi (bez aktywności od godziny)
create or replace function public.touch_room() returns trigger language plpgsql as $$
begin new.touched := now(); return new; end $$;

create or replace function public.clean_rooms() returns trigger
language plpgsql security definer set search_path = public as $$
begin delete from public.rooms where touched < now() - interval '1 hour'; return null; end $$;

drop trigger if exists rooms_touch on public.rooms;
create trigger rooms_touch before update on public.rooms for each row execute function public.touch_room();
drop trigger if exists rooms_clean on public.rooms;
create trigger rooms_clean before insert on public.rooms for each statement execute function public.clean_rooms();

-- Realtime (odświeżanie lobby na żywo)
do $$
declare t text;
begin
  foreach t in array array['rooms', 'players'] loop
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
