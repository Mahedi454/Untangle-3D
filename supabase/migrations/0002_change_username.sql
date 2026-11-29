-- UNTANGLE 3D: allow changing the username (once every 30 days).
-- Run in the Supabase SQL editor after 0001_init.sql.

alter table public.profiles
  add column if not exists username_changed_at timestamptz;

-- change_username: atomic, case-insensitively unique, limited to one change per 30 days.
-- Returns jsonb: {ok: true, username} | {ok: false, error}
--   error: 'auth' | 'invalid' | 'reserved' | 'taken' | 'cooldown' | 'no_profile'
create or replace function public.change_username(p_username text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid      uuid := auth.uid();
  n        text := btrim(coalesce(p_username, ''));
  current_name text;
  last_change  timestamptz;
begin
  if uid is null then
    return jsonb_build_object('ok', false, 'error', 'auth');
  end if;

  select username, username_changed_at into current_name, last_change
    from public.profiles where user_id = uid;
  if current_name is null then
    return jsonb_build_object('ok', false, 'error', 'no_profile');
  end if;

  if n !~ '^[A-Za-z0-9_]{3,16}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  -- Same name (any capitalization): allow fixing capitalization without using the cooldown.
  if lower(n) = lower(current_name) then
    update public.profiles set username = n where user_id = uid;
    return jsonb_build_object('ok', true, 'username', n);
  end if;

  if exists (select 1 from public.reserved_usernames where name = lower(n)) then
    return jsonb_build_object('ok', false, 'error', 'reserved');
  end if;

  if last_change is not null and last_change > now() - interval '30 days' then
    return jsonb_build_object('ok', false, 'error', 'cooldown');
  end if;

  begin
    update public.profiles
       set username = n, username_changed_at = now()
     where user_id = uid;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'taken');
  end;

  return jsonb_build_object('ok', true, 'username', n);
end;
$$;

revoke all on function public.change_username(text) from public, anon;
grant execute on function public.change_username(text) to authenticated;
