-- Economy validation for cloud saves (backward compatible: no data is changed, only writes are checked).
-- The game keeps the wallet on the device; this trigger makes forged or corrupt saves fail instead of
-- being stored. It never lowers or rewrites an existing balance, level, building or gem count.
create or replace function public.validate_economy_save()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  b        jsonb;
  t        text;
  lvl      integer;
  ten_lvl  text[] := array[
    'town_hall','builders_hut','coin_mine','coin_storage','gem_mine','small_house','modern_house',
    'royal_mansion','fountain','royal_garden','windmill','puzzle_tower','market','library','royal_castle'
  ];
  -- most of one type a Town Hall level 7+ allows (BUILD_LIMITS, last tier)
  max_count jsonb := jsonb_build_object(
    'garden',12,'small_house',10,'bridge',6,'fountain',3,'modern_house',4,'coin_factory',3,
    'puzzle_tower',2,'castle',1,'crystal_tower',2,'royal_palace',1,'town_hall',1,'lamp_post',12,
    'statue',4,'wall',60,'gate',4,'guard_tower',4,'builders_hut',3,'coin_mine',2,'coin_storage',3,
    'gem_mine',2,'royal_mansion',2,'royal_garden',2,'windmill',3,'market',3,'library',2,'royal_castle',1
  );
  counts   jsonb := '{}'::jsonb;
  c        integer;
begin
  -- balances are whole numbers, and bounded so an overflowing forged value is rejected
  if (new.data ? 'coins')
     and ((new.data ->> 'coins')::numeric <> trunc((new.data ->> 'coins')::numeric)
          or (new.data ->> 'coins')::numeric > 1000000000) then
    raise exception 'invalid save: coins';
  end if;
  if (new.data ? 'gems')
     and ((new.data ->> 'gems')::numeric <> trunc((new.data ->> 'gems')::numeric)
          or (new.data ->> 'gems')::numeric > 1000000) then
    raise exception 'invalid save: gems';
  end if;

  if new.data ? 'kingdom' then
    for b in select * from jsonb_array_elements(coalesce(new.data -> 'kingdom' -> 'buildings', '[]'::jsonb))
    loop
      t := b ->> 'type';
      lvl := coalesce((b ->> 'level')::integer, 1);
      -- three-level buildings can not be level 4+
      if lvl > case when t = any (ten_lvl) then 10 else 3 end then
        raise exception 'invalid save: building level';
      end if;
      c := coalesce((counts ->> t)::integer, 0) + 1;
      counts := jsonb_set(counts, array[t], to_jsonb(c), true);
      if c > coalesce((max_count ->> t)::integer, 0) then
        raise exception 'invalid save: too many of one building';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists cloud_saves_economy on public.cloud_saves;
create trigger cloud_saves_economy
  before insert or update on public.cloud_saves
  for each row execute function public.validate_economy_save();
