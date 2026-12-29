-- Pokój znika, gdy wyjdzie z niego ostatni gracz. Uruchom w SQL Editor.
create or replace function public.drop_empty_room() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.rooms r where r.code = old.room
    and not exists (select 1 from public.players p where p.room = old.room);
  return null;
end $$;

drop trigger if exists players_empty on public.players;
create trigger players_empty after delete on public.players
  for each row execute function public.drop_empty_room();

-- jednorazowe sprzątnięcie wiszących pokoi
delete from public.rooms where seen < extract(epoch from now()) * 1000 - 150000;
