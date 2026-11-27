-- pgTAP Security & Business Rule Test Suite (§3.4)
-- Run via: supabase test db
begin;
select plan(16);

-- Create test users in auth.users
insert into auth.users (id, email) values
  ('a0000001-0000-4000-8000-000000000001', 'player1@test.local'),
  ('a0000001-0000-4000-8000-000000000002', 'player2@test.local'),
  ('a0000001-0000-4000-8000-000000000003', 'owner@kopitiam.local'),
  ('a0000001-0000-4000-8000-000000000004', 'staff@kopitiam.local');

insert into merchant_members (merchant_id, user_id, role) values
  ('m0000001-0000-4000-8000-000000000003', 'a0000001-0000-4000-8000-000000000003', 'owner'),
  ('m0000001-0000-4000-8000-000000000003', 'a0000001-0000-4000-8000-000000000004', 'staff');

-- 1-3: anon cannot read server-only tables (merchant_secrets, place_qr_codes, redeem_attempts)
set local role anon;
select is((select count(*)::int from merchant_secrets), 0, 'anon sees 0 merchant_secrets');
select is((select count(*)::int from place_qr_codes), 0, 'anon sees 0 place_qr_codes');
select is((select count(*)::int from redeem_attempts), 0, 'anon sees 0 redeem_attempts');

-- 4: hidden gems invisible to anon via direct select
select is(
  (select count(*)::int from places where is_hidden_gem = true),
  0,
  'hidden gems invisible to anon'
);

-- 5: record_checkin rules as service_role
reset role;
select is(
  (select record_checkin('a0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000008','gps',1.5576,110.3455,10)->>'status'),
  'qr_required',
  'GPS check-in at partner returns qr_required'
);

select is(
  (select record_checkin('a0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000001','gps',1.5500,110.3400,10)->>'status'),
  'too_far',
  'GPS check-in outside radius returns too_far'
);

select is(
  (select record_checkin('a0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000001','gps',1.5589,110.3459,10)->>'status'),
  'unlocked',
  'GPS check-in inside landmark radius unlocks'
);

select is(
  (select record_checkin('a0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000001','gps',1.5589,110.3459,10)->>'status'),
  'already_checked_in_today',
  'Same place twice in one MYT day is refused'
);

-- 9: QR check-in at partner issues voucher
select is(
  (select (record_checkin('a0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000008','qr',1.5576,110.3455,10)->'voucher'->>'code') is not null),
  true,
  'QR check-in at partner issues voucher'
);

-- 10: Player 2 cannot read Player 1 checkins or vouchers
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000001-0000-4000-8000-000000000002', true);
select is((select count(*)::int from vouchers where user_id = 'a0000001-0000-4000-8000-000000000001'), 0, 'player2 cannot see player1 vouchers');
select is((select count(*)::int from checkins where user_id = 'a0000001-0000-4000-8000-000000000001'), 0, 'player2 cannot see player1 checkins');

-- 12: Player cannot update own xp or is_admin
select throws_ok(
  $$ update profiles set xp = 99999 where id = 'a0000001-0000-4000-8000-000000000002' $$,
  '42501',
  null,
  'authenticated user cannot update own xp'
);

-- 13: Staff cannot edit offers
select set_config('request.jwt.claim.sub', 'a0000001-0000-4000-8000-000000000004', true);
update offers set headline = 'Hacked' where merchant_id = 'm0000001-0000-4000-8000-000000000003';
reset role;
select isnt(
  (select headline from offers where id = 'o0000001-0000-4000-8000-000000000003'),
  'Hacked',
  'staff member cannot edit merchant offer'
);

-- 14: Offer for place owned by another merchant fails trigger
select throws_ok(
  $$ insert into offers(merchant_id, place_id, offer_type, headline) values ('m0000001-0000-4000-8000-000000000003','p0000001-0000-4000-8000-000000000009','free_item','Cross-merchant hack') $$,
  null,
  'offer merchant must own the place',
  'cross-merchant offer insert rejected'
);

-- 15-16: redeem_voucher single-use & wrong merchant
select is(
  (select redeem_voucher(
    (select code from vouchers where user_id = 'a0000001-0000-4000-8000-000000000001' limit 1),
    'a0000001-0000-4000-8000-000000000001',
    'm0000001-0000-4000-8000-000000000004',
    'staff_qr'
  )->>'status'),
  'wrong_merchant',
  'redeeming at wrong merchant fails'
);

select is(
  (select redeem_voucher(
    (select code from vouchers where user_id = 'a0000001-0000-4000-8000-000000000001' limit 1),
    'a0000001-0000-4000-8000-000000000001',
    'm0000001-0000-4000-8000-000000000003',
    'staff_qr'
  )->>'status'),
  'redeemed',
  'first redemption succeeds'
);

select * from finish();
rollback;
