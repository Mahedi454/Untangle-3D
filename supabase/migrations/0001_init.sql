-- UNTANGLE 3D: initial schema (profiles, unique usernames, cloud saves).
-- Run in the Supabase SQL editor (or `supabase db push`).
-- Requires: Authentication > Providers > Email enabled (players sign in with an emailed 6-digit code).

-- ---------------------------------------------------------------------------
-- Reserved usernames
-- ---------------------------------------------------------------------------
create table if not exists public.reserved_usernames (
  name text primary key check (name = lower(name))
);

insert into public.reserved_usernames (name) values
  ('admin'), ('administrator'), ('moderator'), ('support'), ('system'),
  ('untangle'), ('untangle3d'), ('player'), ('guest'), ('anonymous'), ('official')
on conflict do nothing;

alter table public.reserved_usernames enable row level security;
-- No policies: only security-definer functions read this table.

-- ---------------------------------------------------------------------------
-- Profiles: one permanent, globally unique username per account
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  username   text not null,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9_]{3,16}$')
);

-- Case-insensitive uniqueness: "Neo" and "neo" are the same name.
create unique index if not exists profiles_username_lower_key
  on public.profiles (lower(username));

alter table public.profiles enable row level security;

-- Usernames are public (needed for leaderboards later). Writes happen only through
-- claim_username(); there are intentionally no insert/update/delete policies.
drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable" on public.profiles
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- claim_username: atomic, permanent, case-insensitively unique
-- Returns jsonb: {ok: true, username, already?} | {ok: false, error}
--   error: 'auth' | 'invalid' | 'reserved' | 'taken'
-- ---------------------------------------------------------------------------
create or replace function public.claim_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid      uuid := auth.uid();
  n        text := btrim(coalesce(p_username, ''));
  existing text;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth');
  end if;

  -- A name is permanent: if this account already has one, return it unchanged.
  select username into existing from public.profiles where user_id = uid;
  if existing is not null then
    return jsonb_build_object('ok', true, 'username', existing, 'already', true);
  end if;

  if n !~ '^[A-Za-z0-9_]{3,16}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  if exists (select 1 from public.reserved_usernames where name = lower(n)) then
    return jsonb_build_object('ok', false, 'error', 'reserved');
  end if;

  begin
    insert into public.profiles (user_id, username) values (uid, n);
  exception when unique_violation then
    -- Either someone else took it (unique index) or the account raced itself.
    select username into existing from public.profiles where user_id = uid;
    if existing is not null then
      return jsonb_build_object('ok', true, 'username', existing, 'already', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'taken');
  end;

  return jsonb_build_object('ok', true, 'username', n);
end;
$$;

revoke all on function public.claim_username(text) from public, anon;
grant execute on function public.claim_username(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Cloud saves (convenience backup/sync). NOT authoritative for competition:
-- leaderboards and rewards will use server-validated tables in a later migration.
-- ---------------------------------------------------------------------------
create table if not exists public.cloud_saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  constraint cloud_saves_is_object check (jsonb_typeof(data) = 'object'),
  constraint cloud_saves_size check (pg_column_size(data) < 200000)
);

alter table public.cloud_saves enable row level security;

drop policy if exists "own save select" on public.cloud_saves;
create policy "own save select" on public.cloud_saves
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "own save insert" on public.cloud_saves;
create policy "own save insert" on public.cloud_saves
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "own save update" on public.cloud_saves;
create policy "own save update" on public.cloud_saves
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
