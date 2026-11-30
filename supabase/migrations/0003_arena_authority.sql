-- UNTANGLE 3D: server-authoritative Arena (trophies, battle log, global leaderboard)
-- and validation of cloud saves.
-- Run in the Supabase SQL editor after 0001_init.sql and 0002_change_username.sql.
--
-- What the server decides (the client can no longer forge it):
--   * trophies: only changed by record_battle(), never by writing a save
--   * battle outcome (won/lost) and the trophy change
--   * battle rate (one per 15 seconds, 300 per day)
--   * the shape of a cloud save (kingdom size, building types/levels/positions, counters)
--
-- Known limit: the server does not replay the puzzle, so it can not prove a solve time is real.
-- It only accepts plausible values (see record_battle). Full protection needs the client to send
-- the move log and the server to re-simulate it; that is a later, larger step.

-- ---------------------------------------------------------------------------
-- Player stats: one row per account
-- ---------------------------------------------------------------------------
create table if not exists public.player_stats (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  trophies      integer not null default 0 check (trophies >= 0),
  battles_won   integer not null default 0 check (battles_won >= 0),
  battles_lost  integer not null default 0 check (battles_lost >= 0),
  updated_at    timestamptz not null default now()
);

alter table public.player_stats enable row level security;

drop policy if exists "own stats select" on public.player_stats;
create policy "own stats select" on public.player_stats
  for select to authenticated using (auth.uid() = user_id);
-- No insert/update/delete policies: only security-definer functions write this table.

create index if not exists player_stats_trophies_idx on public.player_stats (trophies desc);

-- ---------------------------------------------------------------------------
-- Battle log
-- ---------------------------------------------------------------------------
create table if not exists public.battle_log (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  level       integer not null check (level between 1 and 1000),
  rival       text not null check (char_length(rival) between 1 and 24),
  rival_time  numeric not null check (rival_time between 10 and 3600),
  your_time   numeric check (your_time is null or your_time between 0 and 7200),
  won         boolean not null,
  delta       integer not null,
  created_at  timestamptz not null default now()
);

create index if not exists battle_log_user_time_idx on public.battle_log (user_id, created_at desc);

alter table public.battle_log enable row level security;

drop policy if exists "own battles select" on public.battle_log;
create policy "own battles select" on public.battle_log
  for select to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- record_battle: the server decides the result and the trophy change
-- Returns jsonb: {ok: true, won, delta, trophies} | {ok: false, error}
--   error: 'auth' | 'invalid' | 'too_fast' | 'daily_limit'
-- ---------------------------------------------------------------------------
create or replace function public.record_battle(
  p_level integer,
  p_rival text,
  p_rival_time numeric,
  p_your_time numeric
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid        uuid := auth.uid();
  rival      text := btrim(coalesce(p_rival, ''));
  max_rival  numeric;
  won        boolean;
  cur        integer;
  change     integer;
  new_total  integer;
  last_at    timestamptz;
  today      integer;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth');
  end if;

  if p_level is null or p_level < 1 or p_level > 1000
     or char_length(rival) < 1 or char_length(rival) > 24
     or p_rival_time is null or p_rival_time < 10
     or (p_your_time is not null and (p_your_time < 4 or p_your_time > 7200)) then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  -- A rival can never be slower than 90% of the level's time limit (same bands as the game).
  max_rival := 0.9 * case
    when p_level <= 50 then 120
    when p_level <= 125 then 180
    when p_level <= 225 then 300
    when p_level <= 375 then 480
    when p_level <= 550 then 600
    when p_level <= 750 then 720
    else 900
  end;
  if p_rival_time > max_rival then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  -- Rate limits.
  select max(created_at) into last_at from public.battle_log where user_id = uid;
  if last_at is not null and last_at > now() - interval '15 seconds' then
    return jsonb_build_object('ok', false, 'error', 'too_fast');
  end if;
  select count(*) into today from public.battle_log
   where user_id = uid and created_at > now() - interval '1 day';
  if today >= 300 then
    return jsonb_build_object('ok', false, 'error', 'daily_limit');
  end if;

  -- The server, not the client, decides who won.
  won := p_your_time is not null and p_your_time < p_rival_time;

  insert into public.player_stats (user_id) values (uid) on conflict do nothing;
  select trophies into cur from public.player_stats where user_id = uid for update;

  change := case when won then 28 else -least(cur, 14) end;
  new_total := cur + change;

  update public.player_stats
     set trophies = new_total,
         battles_won = battles_won + (case when won then 1 else 0 end),
         battles_lost = battles_lost + (case when won then 0 else 1 end),
         updated_at = now()
   where user_id = uid;

  insert into public.battle_log (user_id, level, rival, rival_time, your_time, won, delta)
  values (uid, p_level, rival, p_rival_time, p_your_time, won, change);

  return jsonb_build_object('ok', true, 'won', won, 'delta', change, 'trophies', new_total);
end;
$$;

revoke all on function public.record_battle(integer, text, numeric, numeric) from public, anon;
grant execute on function public.record_battle(integer, text, numeric, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- get_arena_leaderboard: top players plus the caller's own rank
-- Returns jsonb: {top: [{rank, username, trophies}], me: {rank, trophies} | null}
-- ---------------------------------------------------------------------------
create or replace function public.get_arena_leaderboard(p_limit integer default 50)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  uid     uuid := auth.uid();
  lim     integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  top     jsonb;
  me      jsonb;
begin
  if uid is null then
    return jsonb_build_object('top', '[]'::jsonb, 'me', null);
  end if;

  select coalesce(jsonb_agg(row_to_json(r)), '[]'::jsonb) into top
    from (
      select rank() over (order by s.trophies desc) as rank, p.username, s.trophies
        from public.player_stats s
        join public.profiles p on p.user_id = s.user_id
       where s.trophies > 0
       order by s.trophies desc, p.username
       limit lim
    ) r;

  select to_jsonb(x) into me
    from (
      select (select count(*) + 1 from public.player_stats o where o.trophies > s.trophies) as rank,
             s.trophies
        from public.player_stats s
       where s.user_id = uid
    ) x;

  return jsonb_build_object('top', top, 'me', me);
end;
$$;

revoke all on function public.get_arena_leaderboard(integer) from public, anon;
grant execute on function public.get_arena_leaderboard(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Cloud save validation. The save stays a convenience backup, but it must be well formed and it
-- can not carry forged trophies: they are always overwritten with the server value.
-- ---------------------------------------------------------------------------
create or replace function public.validate_cloud_save()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  b          jsonb;
  seen       text[] := '{}';
  uid_text   text;
  allowed    text[] := array[
    'small_house','modern_house','castle','puzzle_tower','coin_factory','crystal_tower',
    'garden','fountain','bridge','royal_palace','town_hall','lamp_post','statue',
    'wall','gate','guard_tower','builders_hut','coin_mine','coin_storage','gem_mine','royal_mansion','royal_garden','windmill','market','library','royal_castle'
  ];
  n          integer;
  server_trophies integer;
begin
  -- counters must be non-negative integers
  if coalesce((new.data ->> 'coins')::numeric, 0) < 0
     or coalesce((new.data ->> 'gems')::numeric, 0) < 0
     or coalesce((new.data ->> 'xp')::numeric, 0) < 0 then
    raise exception 'invalid save: negative counters';
  end if;

  if new.data ? 'kingdom' then
    if jsonb_typeof(new.data -> 'kingdom') <> 'object' then
      raise exception 'invalid save: kingdom';
    end if;
    n := coalesce(jsonb_array_length(new.data -> 'kingdom' -> 'buildings'), 0);
    if n > 225 then
      raise exception 'invalid save: too many buildings';
    end if;
    for b in select * from jsonb_array_elements(coalesce(new.data -> 'kingdom' -> 'buildings', '[]'::jsonb))
    loop
      if jsonb_typeof(b) <> 'object'
         or not ((b ->> 'type') = any (allowed))
         or coalesce((b ->> 'col')::integer, -1) not between 0 and 14
         or coalesce((b ->> 'row')::integer, -1) not between 0 and 14
         or coalesce((b ->> 'level')::integer, 0) not between 1 and 10 then
        raise exception 'invalid save: building';
      end if;
      uid_text := b ->> 'uid';
      if uid_text is null or uid_text = any (seen) then
        raise exception 'invalid save: duplicate building';
      end if;
      seen := seen || uid_text;
    end loop;
  end if;

  -- trophies are owned by the server
  select trophies into server_trophies from public.player_stats where user_id = new.user_id;
  new.data := jsonb_set(new.data, '{trophies}', to_jsonb(coalesce(server_trophies, 0)), true);

  return new;
end;
$$;

drop trigger if exists cloud_saves_validate on public.cloud_saves;
create trigger cloud_saves_validate
  before insert or update on public.cloud_saves
  for each row execute function public.validate_cloud_save();
