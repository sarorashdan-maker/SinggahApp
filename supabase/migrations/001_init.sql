-- Kuching Quest Pilot v2 — Core Schema, Functions, Triggers, RLS & Realtime
create extension if not exists postgis;
create extension if not exists pgcrypto;

create or replace function myt_today() returns date
language sql stable as $$ select (now() at time zone 'Asia/Kuala_Lumpur')::date $$;

-- Players and roles ------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  xp int not null default 0,
  locale text not null default 'en' check (locale in ('en','ms','zh')),
  visitor_type text check (visitor_type in ('local','visitor')),
  is_admin boolean not null default false,
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

-- Content ---------------------------------------------------------------
create table collectibles (
  id uuid primary key default gen_random_uuid(),
  set_slug text not null,
  slug text unique not null,
  name text not null,
  lore text not null,
  image_url text not null,
  model_url text,
  ios_model_url text,
  rarity text not null default 'common' check (rarity in ('common','rare','legendary')),
  created_at timestamptz not null default now()
);

create table merchants (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  category text not null default 'Cafe & Kopitiam',
  cpa_rate_cents int not null default 150 check (cpa_rate_cents >= 0), -- MYR sen (150 = RM1.50), admin-only
  billing_status text not null default 'trial' check (billing_status in ('trial','active','paused')),
  created_at timestamptz not null default now()
);

create table merchant_members (
  merchant_id uuid not null references merchants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','staff')),
  primary key (merchant_id, user_id)
);

-- Server-only secrets: RLS on, NO policies
create table merchant_secrets (
  merchant_id uuid primary key references merchants(id) on delete cascade,
  staff_pin_hash text,
  pin_updated_at timestamptz,
  counter_secret bytea not null default gen_random_bytes(32)
);

create table places (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid references merchants(id) on delete set null,
  kind text not null check (kind in ('landmark','partner')),
  is_hidden_gem boolean not null default false,
  name text not null,
  short_name text not null,
  description text not null,
  mascot_tip text,
  location geography(Point, 4326) not null,
  unlock_radius_m int not null default 75 check (unlock_radius_m between 30 and 300),
  reveal_radius_m int not null default 200,
  is_indoor boolean not null default false,
  collectible_id uuid references collectibles(id),
  xp_reward int not null default 100,
  photo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'landmark' or merchant_id is not null)
);
create index idx_places_location on places using gist (location);

-- Server-only: RLS on, NO policies
create table place_qr_codes (
  place_id uuid primary key references places(id) on delete cascade,
  code text unique not null default encode(gen_random_bytes(8), 'hex'),
  rotated_at timestamptz not null default now()
);

create table quests (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  city text not null default 'Kuching',
  category text not null check (category in ('heritage','food','night','mixed')),
  est_minutes int not null default 120,
  difficulty text not null default 'Easy',
  required_stops int not null check (required_stops > 0),
  completion_bonus_xp int not null default 200,
  cover_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table quest_stops (
  quest_id uuid not null references quests(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  step_order int not null,
  clue_text text not null,
  is_rainy_day_pick boolean not null default false,
  primary key (quest_id, place_id)
);

-- Offers and lures ------------------------------------------------------
create table offers (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  offer_type text not null check (offer_type in ('free_item','percent_off','flat_off','secret_menu')),
  headline text not null,
  terms text,
  discount_value text,
  daily_cap int not null default 25 check (daily_cap between 1 and 1000),
  max_per_user int not null default 1 check (max_per_user >= 1),
  voucher_valid_days int not null default 7 check (voucher_valid_days between 1 and 60),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index one_active_offer_per_place on offers(place_id) where is_active;

create table lure_windows (
  id uuid primary key default gen_random_uuid(),
  place_id uuid not null references places(id) on delete cascade,
  label text not null,
  days_of_week smallint[] not null
    check (cardinality(days_of_week) > 0 and days_of_week <@ array[0,1,2,3,4,5,6]::smallint[]),
  start_time time not null,
  end_time time not null check (end_time > start_time),
  xp_multiplier numeric(3,1) not null default 2.0 check (xp_multiplier between 1 and 3),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- Player activity -------------------------------------------------------
create table checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  method text not null check (method in ('gps','qr')),
  local_date date not null default myt_today(),
  reported_location geography(Point, 4326),
  accuracy_m real,
  distance_m real,
  xp_awarded int not null default 0,
  lure_multiplier numeric(3,1) not null default 1.0,
  is_first_visit boolean not null,
  flags text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, place_id, local_date)
);
create index idx_checkins_place on checkins(place_id, created_at desc);
create index idx_checkins_user on checkins(user_id, created_at desc);

create table user_collectibles (
  user_id uuid not null references auth.users(id) on delete cascade,
  collectible_id uuid not null references collectibles(id) on delete cascade,
  place_id uuid references places(id) on delete set null,
  checkin_id uuid references checkins(id) on delete set null,
  collected_at timestamptz not null default now(),
  primary key (user_id, collectible_id)
);

create table quest_completions (
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id uuid not null references quests(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, quest_id)
);

-- user_id nullable + ON DELETE SET NULL preserves merchant CPA billing on PDPA account deletion
create table vouchers (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  offer_id uuid not null references offers(id) on delete restrict,
  merchant_id uuid not null references merchants(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  checkin_id uuid references checkins(id) on delete set null,
  headline_snapshot text not null,
  terms_snapshot text,
  discount_snapshot text,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  redeemed_local_date date,
  redeem_method text check (redeem_method in ('staff_qr','staff_pin')),
  cpa_billed_cents int not null default 0,
  check ((redeemed_at is null) = (redeemed_local_date is null))
);
create index idx_vouchers_offer_day on vouchers(offer_id, redeemed_local_date);
create index idx_vouchers_merchant on vouchers(merchant_id, issued_at desc);
create index idx_vouchers_user on vouchers(user_id);

-- Server-only: RLS on, NO policies
create table redeem_attempts (
  id bigserial primary key,
  voucher_id uuid,
  user_id uuid,
  merchant_id uuid,
  method text,
  success boolean not null,
  reason text,
  created_at timestamptz not null default now()
);
create index idx_redeem_attempts on redeem_attempts(voucher_id, created_at desc);
create index idx_redeem_attempts_merchant on redeem_attempts(merchant_id, created_at desc);

-- Reviews (verified visits only) ----------------------------------------
create table reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id uuid not null references places(id) on delete cascade,
  checkin_id uuid not null references checkins(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  helpful_count int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, place_id)
);
create index idx_reviews_place on reviews(place_id, status, created_at desc);

create table review_votes (
  review_id uuid not null references reviews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

-- Analytics -------------------------------------------------------------
create table events (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (name in (
    'app_open','quest_start','stop_unlocked','quest_complete','voucher_issued',
    'voucher_redeemed','review_submitted','account_linked','gps_denied','camera_denied')),
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index idx_events_name on events(name, created_at);

-- =======================================================================
-- Functions & Triggers
-- =======================================================================

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function offers_guard() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from places where id = new.place_id and merchant_id = new.merchant_id) then
    raise exception 'offer merchant must own the place';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trg_offers_guard before insert or update on offers
  for each row execute function offers_guard();

-- Keep reviews.helpful_count synced with review_votes
create or replace function sync_review_helpful_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update reviews set helpful_count = helpful_count + 1 where id = new.review_id;
    return new;
  elsif tg_op = 'DELETE' then
    update reviews set helpful_count = greatest(0, helpful_count - 1) where id = old.review_id;
    return old;
  end if;
  return null;
end $$;
create trigger trg_review_votes_sync after insert or delete on review_votes
  for each row execute function sync_review_helpful_count();

create or replace function lure_multiplier(p_place uuid, p_at timestamptz default now())
returns numeric language sql stable as $$
  select coalesce(max(xp_multiplier), 1.0) from lure_windows
  where place_id = p_place and is_enabled
    and extract(dow from (p_at at time zone 'Asia/Kuala_Lumpur'))::smallint = any(days_of_week)
    and (p_at at time zone 'Asia/Kuala_Lumpur')::time >= start_time
    and (p_at at time zone 'Asia/Kuala_Lumpur')::time <  end_time
$$;

create or replace function generate_voucher_code() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare alphabet text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; b bytea := gen_random_bytes(8); v_out text := '';
begin
  for i in 0..7 loop v_out := v_out || substr(alphabet, (get_byte(b, i) % 32) + 1, 1); end loop;
  return substr(v_out, 1, 4) || '-' || substr(v_out, 5, 4);
end $$;

create or replace function record_checkin(
  p_user uuid, p_place uuid, p_method text,
  p_lat double precision default null, p_lng double precision default null, p_accuracy real default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  pl places%rowtype; o offers%rowtype; v vouchers%rowtype;
  v_point geography; v_dist real; v_flags text[] := '{}';
  v_last_at timestamptz; v_last_loc geography; v_secs double precision;
  v_first boolean; v_mult numeric; v_xp int; v_checkin uuid; v_issued int;
  v_completed uuid[]; v_bonus int; v_suspended boolean;
begin
  select suspended into v_suspended from profiles where id = p_user;
  if coalesce(v_suspended, false) then
    return jsonb_build_object('status','suspended');
  end if;

  select * into pl from places where id = p_place and is_active;
  if not found then return jsonb_build_object('status','place_not_found'); end if;

  if p_lat is not null and p_lng is not null then
    v_point := st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography;
    v_dist  := st_distance(v_point, pl.location);
  end if;

  if p_method = 'gps' then
    if pl.kind = 'partner' then return jsonb_build_object('status','qr_required'); end if;
    if v_point is null then return jsonb_build_object('status','location_required'); end if;
    if coalesce(p_accuracy, 9999) > 100 then
      return jsonb_build_object('status','accuracy_too_low','accuracy_m', round(p_accuracy));
    end if;
    if v_dist > pl.unlock_radius_m + greatest(0, least(coalesce(p_accuracy, 0), 30)) then
      return jsonb_build_object('status','too_far','distance_m', round(v_dist));
    end if;
  elsif p_method = 'qr' then
    if v_point is not null and v_dist > 500 then v_flags := v_flags || 'qr_far_from_venue'; end if;
  else
    return jsonb_build_object('status','bad_method');
  end if;

  select created_at, reported_location into v_last_at, v_last_loc
    from checkins where user_id = p_user and reported_location is not null
    order by created_at desc limit 1;
  if v_point is not null and v_last_loc is not null then
    v_secs := greatest(extract(epoch from now() - v_last_at), 1);
    if st_distance(v_point, v_last_loc) / v_secs * 3.6 > 120 then
      v_flags := v_flags || 'impossible_speed';
    end if;
  end if;

  v_first := not exists (select 1 from checkins where user_id = p_user and place_id = p_place);
  v_mult  := lure_multiplier(p_place);
  v_xp    := round((case when v_first then pl.xp_reward else pl.xp_reward * 0.25 end) * v_mult);

  insert into checkins(user_id, place_id, method, reported_location, accuracy_m, distance_m,
                       xp_awarded, lure_multiplier, is_first_visit, flags)
  values (p_user, p_place, p_method, v_point, p_accuracy, v_dist, v_xp, v_mult, v_first, v_flags)
  on conflict (user_id, place_id, local_date) do nothing
  returning id into v_checkin;
  if v_checkin is null then return jsonb_build_object('status','already_checked_in_today'); end if;

  update profiles set xp = xp + v_xp where id = p_user;

  if v_first and pl.collectible_id is not null then
    insert into user_collectibles(user_id, collectible_id, place_id, checkin_id)
    values (p_user, pl.collectible_id, p_place, v_checkin) on conflict do nothing;
  end if;

  if pl.kind = 'partner' and p_method = 'qr' then
    select * into o from offers where place_id = p_place and is_active;
    if found then
      select count(*) into v_issued from vouchers where user_id = p_user and offer_id = o.id;
      if v_issued < o.max_per_user then
        insert into vouchers(code, user_id, offer_id, merchant_id, place_id, checkin_id,
                             headline_snapshot, terms_snapshot, discount_snapshot, expires_at)
        values (generate_voucher_code(), p_user, o.id, o.merchant_id, p_place, v_checkin,
                o.headline, o.terms, o.discount_value,
                now() + make_interval(days => o.voucher_valid_days))
        returning * into v;
      end if;
    end if;
  end if;

  with done as (
    select q.id as quest_id, q.completion_bonus_xp
    from quest_stops qs join quests q on q.id = qs.quest_id and q.is_published
    where qs.place_id = p_place
      and (select count(distinct c.place_id) from checkins c
           join quest_stops s2 on s2.place_id = c.place_id and s2.quest_id = q.id
           where c.user_id = p_user) >= q.required_stops
  ), ins as (
    insert into quest_completions(user_id, quest_id)
    select p_user, quest_id from done on conflict do nothing returning quest_id
  )
  select coalesce(array_agg(ins.quest_id), '{}'), coalesce(sum(d.completion_bonus_xp), 0)
    into v_completed, v_bonus
  from ins join done d using (quest_id);
  if v_bonus > 0 then update profiles set xp = xp + v_bonus where id = p_user; end if;

  return jsonb_build_object(
    'status','unlocked', 'checkin_id', v_checkin, 'place_id', p_place,
    'xp', v_xp, 'lure_multiplier', v_mult, 'first_visit', v_first,
    'collectible_id', case when v_first then pl.collectible_id end,
    'voucher', case when v.id is null then null else jsonb_build_object(
       'code', v.code, 'headline', v.headline_snapshot, 'expires_at', v.expires_at) end,
    'quests_completed', to_jsonb(v_completed), 'bonus_xp', v_bonus);
end $$;

create or replace function redeem_voucher(p_code text, p_user uuid, p_merchant uuid, p_method text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v vouchers%rowtype; o offers%rowtype; v_used int; v_rate int;
begin
  select * into v from vouchers where code = p_code for update;
  if not found or v.user_id is null or v.user_id <> p_user then
    return jsonb_build_object('status','not_found');
  end if;
  if v.merchant_id <> p_merchant then return jsonb_build_object('status','wrong_merchant'); end if;
  if v.redeemed_at is not null then
    return jsonb_build_object('status','already_used','redeemed_at', v.redeemed_at);
  end if;
  if v.expires_at < now() then return jsonb_build_object('status','expired'); end if;

  select * into o from offers where id = v.offer_id for update;
  select count(*) into v_used from vouchers
    where offer_id = o.id and redeemed_local_date = myt_today();
  if v_used >= o.daily_cap then
    return jsonb_build_object('status','cap_reached','resets','tomorrow_myt');
  end if;

  select cpa_rate_cents into v_rate from merchants where id = v.merchant_id;
  update vouchers set redeemed_at = now(), redeemed_local_date = myt_today(),
                      redeem_method = p_method, cpa_billed_cents = v_rate
   where id = v.id;
  return jsonb_build_object('status','redeemed','redeemed_at', now(),
                            'remaining_today', o.daily_cap - v_used - 1);
end $$;

create or replace function set_staff_pin(p_merchant uuid, p_pin text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_pin !~ '^\d{4}$' or p_pin in ('0000','1111','1234','2222','4321','9999') then
    raise exception 'weak_pin';
  end if;
  insert into merchant_secrets(merchant_id, staff_pin_hash, pin_updated_at)
  values (p_merchant, crypt(p_pin, gen_salt('bf')), now())
  on conflict (merchant_id) do update set staff_pin_hash = excluded.staff_pin_hash, pin_updated_at = now();
end $$;

create or replace function verify_staff_pin(p_merchant uuid, p_pin text) returns boolean
language sql security definer set search_path = public, extensions as $$
  select coalesce((select staff_pin_hash = crypt(p_pin, staff_pin_hash)
                   from merchant_secrets where merchant_id = p_merchant and staff_pin_hash is not null), false)
$$;

-- Safe public reviews view helper (avoids weakening profiles/checkins RLS)
create or replace function get_public_reviews(p_place uuid)
returns table (
  id uuid,
  user_id uuid,
  place_id uuid,
  checkin_id uuid,
  rating smallint,
  body text,
  status text,
  helpful_count int,
  created_at timestamptz,
  reviewer_name text,
  reviewer_xp int,
  visited_date date
)
language sql stable security definer set search_path = public as $$
  select
    r.id, r.user_id, r.place_id, r.checkin_id, r.rating, r.body, r.status,
    r.helpful_count, r.created_at,
    coalesce(pr.display_name, 'Kuching Explorer') as reviewer_name,
    coalesce(pr.xp, 0) as reviewer_xp,
    c.local_date as visited_date
  from reviews r
  join checkins c on c.id = r.checkin_id
  left join profiles pr on pr.id = r.user_id
  where r.place_id = p_place and r.status = 'published'
  order by r.helpful_count desc, r.created_at desc;
$$;

-- Merchant analytics RPC
create or replace function merchant_stats(p_merchant uuid, p_from date default (myt_today() - 30), p_to date default myt_today())
returns jsonb language sql stable security definer set search_path = public as $$
  with place_ids as (select id from places where merchant_id = p_merchant),
  ci as (
    select * from checkins
    where place_id in (select id from place_ids) and method = 'qr'
      and local_date between p_from and p_to
  ),
  vo as (
    select * from vouchers
    where merchant_id = p_merchant
      and (issued_at at time zone 'Asia/Kuala_Lumpur')::date between p_from and p_to
  ),
  active_o as (
    select id, daily_cap from offers where merchant_id = p_merchant and is_active limit 1
  ),
  today_red as (
    select count(*)::int as cnt from vouchers
    where offer_id = (select id from active_o) and redeemed_local_date = myt_today()
  ),
  rev as (
    select round(avg(rating)::numeric, 1) as avg_rating, count(*)::int as cnt
    from reviews where place_id in (select id from place_ids) and status = 'published'
  )
  select jsonb_build_object(
    'qr_checkins', (select count(*) from ci),
    'unique_visitors', (select count(distinct user_id) from ci),
    'vouchers_issued', (select count(*) from vo),
    'redemptions', (select count(*) from vo where redeemed_at is not null),
    'conversion_pct', case when (select count(*) from vo) = 0 then 0
      else round((select count(*) from vo where redeemed_at is not null)::numeric * 100 / (select count(*) from vo)) end,
    'accrued_cpa_cents', coalesce((select sum(cpa_billed_cents) from vo where redeemed_at is not null), 0),
    'redeemed_today', (select cnt from today_red),
    'daily_cap', coalesce((select daily_cap from active_o), 0),
    'avg_rating', (select avg_rating from rev),
    'review_count', (select cnt from rev)
  );
$$;

-- Admin Pilot Funnel RPC
create or replace function pilot_funnel(p_from date default (myt_today() - 90), p_to date default myt_today())
returns jsonb language sql stable security definer set search_path = public as $$
  with ci as (select * from checkins where local_date between p_from and p_to),
  vo as (select * from vouchers where (issued_at at time zone 'Asia/Kuala_Lumpur')::date between p_from and p_to),
  ev as (select * from events where (created_at at time zone 'Asia/Kuala_Lumpur')::date between p_from and p_to),
  starts as (select count(*)::int as n from ev where name = 'quest_start'),
  comps as (select count(*)::int as n from quest_completions where (completed_at at time zone 'Asia/Kuala_Lumpur')::date between p_from and p_to),
  players_multi as (
    select count(*)::int as n from (
      select user_id from ci group by user_id having count(distinct place_id) >= 3
    ) t
  ),
  total_players as (select greatest(count(distinct user_id), 1)::int as n from ci)
  select jsonb_build_object(
    'quest_starts', (select n from starts),
    'quest_completions', (select n from comps),
    'quest_completion_rate_pct', case when (select n from starts) = 0 then 0 else round((select n from comps)::numeric * 100 / (select n from starts)) end,
    'verified_checkins', (select count(*) from ci),
    'reward_redemptions', (select count(*) from vo where redeemed_at is not null),
    'verified_reviews_published', (select count(*) from reviews where status = 'published'),
    'players_3plus_venues_pct', round((select n from players_multi)::numeric * 100 / (select n from total_players))
  );
$$;

-- PDPA account deletion (service role invokes auth.admin.deleteUser after anonymizing/keeping billed vouchers via ON DELETE SET NULL)
create or replace function delete_user_data(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- Billed vouchers stay intact because vouchers.user_id is ON DELETE SET NULL;
  -- unredeemed vouchers for the deleted user are also orphaned and cannot be redeemed.
  delete from profiles where id = p_user;
end $$;

-- Explicit EXECUTE grants: ONLY service_role can call privileged business RPCs
revoke execute on function record_checkin(uuid, uuid, text, double precision, double precision, real) from public, anon, authenticated;
revoke execute on function redeem_voucher(text, uuid, uuid, text) from public, anon, authenticated;
revoke execute on function set_staff_pin(uuid, text) from public, anon, authenticated;
revoke execute on function verify_staff_pin(uuid, text) from public, anon, authenticated;
revoke execute on function generate_voucher_code() from public, anon, authenticated;
revoke execute on function merchant_stats(uuid, date, date) from public, anon, authenticated;
revoke execute on function pilot_funnel(date, date) from public, anon, authenticated;
revoke execute on function delete_user_data(uuid) from public, anon, authenticated;

grant execute on function record_checkin(uuid, uuid, text, double precision, double precision, real) to service_role;
grant execute on function redeem_voucher(text, uuid, uuid, text) to service_role;
grant execute on function set_staff_pin(uuid, text) to service_role;
grant execute on function verify_staff_pin(uuid, text) to service_role;
grant execute on function generate_voucher_code() to service_role;
grant execute on function merchant_stats(uuid, date, date) to service_role;
grant execute on function pilot_funnel(date, date) to service_role;
grant execute on function delete_user_data(uuid) to service_role;

-- =======================================================================
-- Row-Level Security (RLS)
-- =======================================================================

alter table profiles enable row level security;
alter table collectibles enable row level security;
alter table merchants enable row level security;
alter table merchant_members enable row level security;
alter table merchant_secrets enable row level security;
alter table places enable row level security;
alter table place_qr_codes enable row level security;
alter table quests enable row level security;
alter table quest_stops enable row level security;
alter table offers enable row level security;
alter table lure_windows enable row level security;
alter table checkins enable row level security;
alter table user_collectibles enable row level security;
alter table quest_completions enable row level security;
alter table vouchers enable row level security;
alter table redeem_attempts enable row level security;
alter table reviews enable row level security;
alter table review_votes enable row level security;
alter table events enable row level security;

create or replace function is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;

create or replace function is_member(m uuid, owner_only boolean default false) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from merchant_members where merchant_id = m and user_id = auth.uid()
                 and (not owner_only or role = 'owner')) $$;

-- Catalogue (public read)
create policy q_read  on quests       for select using (is_published or is_admin());
create policy qs_read on quest_stops  for select using (true);
create policy c_read  on collectibles for select using (true);
create policy p_read  on places for select using (
  (is_active and not is_hidden_gem) or is_admin() or (merchant_id is not null and is_member(merchant_id)));

-- Offers & lures
create policy o_read   on offers for select using (is_active or is_member(merchant_id) or is_admin());
create policy o_write  on offers for insert with check (is_member(merchant_id, true) or is_admin());
create policy o_update on offers for update using (is_member(merchant_id, true) or is_admin())
                                           with check (is_member(merchant_id, true) or is_admin());
create policy l_read  on lure_windows for select using (true);
create policy l_write on lure_windows for all
  using (is_admin() or exists (select 1 from places p where p.id = place_id and is_member(p.merchant_id, true)))
  with check (is_admin() or exists (select 1 from places p where p.id = place_id and is_member(p.merchant_id, true)));

-- Merchants (cpa_rate and billing are admin-only)
create policy m_read  on merchants for select using (is_member(id) or is_admin());
create policy mm_read on merchant_members for select using (user_id = auth.uid() or is_member(merchant_id, true) or is_admin());

-- Profiles: read own; update ONLY display_name, locale, visitor_type
create policy pr_read   on profiles for select using (id = auth.uid() or is_admin());
create policy pr_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from authenticated;
grant update (display_name, locale, visitor_type) on profiles to authenticated;

-- Player activity: read own; merchants see venue rows; writes via service_role only
create policy ci_read on checkins for select using (
  user_id = auth.uid() or is_admin() or exists (select 1 from places p where p.id = place_id and is_member(p.merchant_id)));
create policy uc_read on user_collectibles  for select using (user_id = auth.uid() or is_admin());
create policy qc_read on quest_completions  for select using (user_id = auth.uid() or is_admin());
create policy v_read  on vouchers for select using (user_id = auth.uid() or is_member(merchant_id) or is_admin());

-- Reviews
create policy r_read    on reviews for select using (status = 'published' or user_id = auth.uid() or is_admin());
create policy rv_read   on review_votes for select using (true);
create policy rv_insert on review_votes for insert with check (
  user_id = auth.uid() and exists (select 1 from reviews r where r.id = review_id and r.status = 'published' and r.user_id <> auth.uid()));
create policy rv_delete on review_votes for delete using (user_id = auth.uid());

-- Analytics
create policy e_insert on events for insert with check (user_id is null or user_id = auth.uid());
create policy e_read   on events for select using (is_admin());

-- Admin write access on content tables
create policy admin_collectibles on collectibles for all using (is_admin()) with check (is_admin());
create policy admin_places on places for all using (is_admin()) with check (is_admin());
create policy admin_quests on quests for all using (is_admin()) with check (is_admin());
create policy admin_quest_stops on quest_stops for all using (is_admin()) with check (is_admin());
create policy admin_merchants on merchants for all using (is_admin()) with check (is_admin());
create policy admin_merchant_members on merchant_members for all using (is_admin()) with check (is_admin());
create policy admin_reviews on reviews for all using (is_admin()) with check (is_admin());

-- Realtime publication
alter publication supabase_realtime add table offers, lure_windows, vouchers, checkins;
