begin;

create table if not exists public.jp_developer_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  room_id text not null,
  peer text not null,
  expires_at timestamptz not null
);
create index if not exists jp_developer_presence_room_peer
  on public.jp_developer_presence (room_id, peer);
alter table public.jp_developer_presence enable row level security;
revoke all on public.jp_developer_presence from public, anon, authenticated;

create or replace function public.jp_set_developer_title(p_room text, p_peer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_room is null and p_peer is null then
    delete from public.jp_developer_presence where user_id = owner_id;
    return;
  end if;
  if not exists (
    select 1 from auth.users u
    where u.id = owner_id and u.raw_app_meta_data -> 'jejak_developer' = 'true'::jsonb
  ) then
    raise exception 'Developer role required' using errcode = '42501';
  end if;
  if p_room is null or p_room !~ '^[a-f0-9]{12}$'
     or p_peer is null or p_peer !~ '^([A-Z0-9]{8}|[a-f0-9]{24})$' then
    raise exception 'Invalid room or peer' using errcode = '22023';
  end if;
  insert into public.jp_developer_presence (user_id, room_id, peer, expires_at)
  values (owner_id, p_room, p_peer, now() + interval '6 minutes')
  on conflict (user_id) do update
  set room_id = excluded.room_id, peer = excluded.peer, expires_at = excluded.expires_at;
end;
$$;

create or replace function public.jp_developer_titles(p_room text, p_peers text[])
returns table(peer text, title text)
language sql stable
security definer
set search_path = ''
as $$
  select p.peer, coalesce(nullif(left(btrim(u.raw_user_meta_data ->> 'jejak_title'), 32), ''), 'Developer')
  from public.jp_developer_presence p
  join auth.users u on p.user_id = u.id
  where p_room ~ '^[a-f0-9]{12}$'
    and cardinality(p_peers) between 1 and 40
    and p.room_id = p_room and p.peer = any(p_peers)
    and p.expires_at > now()
    and u.raw_app_meta_data -> 'jejak_developer' = 'true'::jsonb
$$;

revoke all on function public.jp_set_developer_title(text, text) from public, anon, authenticated;
revoke all on function public.jp_developer_titles(text, text[]) from public, anon, authenticated;
grant execute on function public.jp_set_developer_title(text, text) to authenticated;
grant execute on function public.jp_developer_titles(text, text[]) to anon, authenticated;

commit;
