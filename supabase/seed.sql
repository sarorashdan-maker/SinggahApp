-- Kuching Quest Pilot v2 Seed Data (mirrors src/lib/mock/seedData.ts)
-- Coordinates are approximate; ASAI verifies on-site via /admin/places map picker.

-- 12 Kuching Cats Collectibles
insert into collectibles (id, set_slug, slug, name, lore, image_url, rarity) values
  ('c0000001-0000-4000-8000-000000000001','kuching-cats','waterfront-cat','Waterfront Cat','Watches wooden tambang sampans cross the Sarawak River at golden hour.','/art/collectibles/waterfront-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000002','kuching-cats','tower-cat','Tower Cat','Perches atop the 1879 Square Tower keeping an eye on river breezes.','/art/collectibles/tower-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000003','kuching-cats','clocktower-cat','Clocktower Cat','Counts every chime beneath the white arches of the Old Courthouse.','/art/collectibles/clocktower-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000004','kuching-cats','carpenter-cat','Carpenter Cat','Knows every carved signboard and heritage five-foot way on Carpenter Street.','/art/collectibles/carpenter-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000005','kuching-cats','lantern-cat','Lantern Cat','Naps by the crimson incense coils of Kuching''s oldest temple.','/art/collectibles/lantern-cat.svg','rare'),
  ('c0000001-0000-4000-8000-000000000006','kuching-cats','pua-cat','Pua Cat','Wears a tiny hand-dyed Iban pua kumbu scarf from the weaving studio.','/art/collectibles/pua-cat.svg','rare'),
  ('c0000001-0000-4000-8000-000000000007','kuching-cats','sape-cat','Sape Cat','Strums gentle rainforest melodies on a miniature carved sape lute.','/art/collectibles/sape-cat.svg','legendary'),
  ('c0000001-0000-4000-8000-000000000008','kuching-cats','kopi-cat','Kopi Cat','Brews thick Hainanese kopi-o kosong with butter toast every afternoon.','/art/collectibles/kopi-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000009','kuching-cats','lapis-cat','Lapis Cat','Layered in rainbow Sarawak kek lapis patterns with pandan and prune.','/art/collectibles/lapis-cat.svg','rare'),
  ('c0000001-0000-4000-8000-000000000010','kuching-cats','spice-cat','Spice Cat','Guards burlap sacks of fragrant Sarawak black and white pepper.','/art/collectibles/spice-cat.svg','common'),
  ('c0000001-0000-4000-8000-000000000011','kuching-cats','laksa-cat','Laksa Cat','Never leaves home without sambal belacan and fresh calamansi lime.','/art/collectibles/laksa-cat.svg','legendary'),
  ('c0000001-0000-4000-8000-000000000012','kuching-cats','courthouse-cat','Courthouse Cat','Sips iced pandan latte under the heritage colonial veranda.','/art/collectibles/courthouse-cat.svg','rare')
on conflict (slug) do nothing;

-- 7 Partner Merchants (fictional pilot demo names)
insert into merchants (id, business_name, category, cpa_rate_cents, billing_status) values
  ('m0000001-0000-4000-8000-000000000001','Tenun Pua Weaving Studio','Craft & Heritage',150,'trial'),
  ('m0000001-0000-4000-8000-000000000002','Sape Music Workshop','Culture & Music',150,'trial'),
  ('m0000001-0000-4000-8000-000000000003','Kopitiam Carpenter','Cafe & Kopitiam',150,'active'),
  ('m0000001-0000-4000-8000-000000000004','Kek Lapis Corner','Bakery & Gifts',150,'active'),
  ('m0000001-0000-4000-8000-000000000005','Rempah Spice House','Spices & Pantry',150,'trial'),
  ('m0000001-0000-4000-8000-000000000006','Gerai Laksa Mak Su','Local Street Food',150,'active'),
  ('m0000001-0000-4000-8000-000000000007','Old Courthouse Café','Cafe & Heritage',150,'active')
on conflict (id) do nothing;

insert into merchant_secrets (merchant_id)
select id from merchants on conflict (merchant_id) do nothing;

-- 12 Places (5 Landmarks + 7 Partners)
insert into places (id, merchant_id, kind, is_hidden_gem, name, short_name, description, mascot_tip, location, unlock_radius_m, reveal_radius_m, is_indoor, collectible_id, xp_reward) values
  ('p0000001-0000-4000-8000-000000000001',null,'landmark',false,'Kuching Waterfront','Waterfront','900-meter riverside esplanade lined with wooden tambang jetties and Darul Hana Bridge views.','Stand near the Darul Hana S-bridge for the best sunset reflection over the Astana.',st_setsrid(st_makepoint(110.3459,1.5589),4326)::geography,75,200,false,'c0000001-0000-4000-8000-000000000001',100),
  ('p0000001-0000-4000-8000-000000000002',null,'landmark',false,'Square Tower','Square Tower','Whitewashed 1879 Brooke-era fortress tower overlooking the Sarawak River.','Look closely at the cast-iron Brooke crest above the arched doorway.',st_setsrid(st_makepoint(110.3446,1.5598),4326)::geography,75,200,false,'c0000001-0000-4000-8000-000000000002',100),
  ('p0000001-0000-4000-8000-000000000003',null,'landmark',false,'Old Courthouse','Old Courthouse','Restored 1874 colonial civic landmark featuring shaded courtyards and the iconic clocktower.','Great monsoon shelter! Duck beneath the colonnade arches when tropical rain rolls in.',st_setsrid(st_makepoint(110.3449,1.5593),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000003',100),
  ('p0000001-0000-4000-8000-000000000004',null,'landmark',false,'Carpenter Street Arch','Carpenter Arch','Ornate crimson Chinatown gateway opening into Kuching''s historic shophouse corridor.','Spot the vintage wooden goldsmith plaques hanging above the five-foot walkways.',st_setsrid(st_makepoint(110.3452,1.5577),4326)::geography,75,200,false,'c0000001-0000-4000-8000-000000000004',100),
  ('p0000001-0000-4000-8000-000000000005',null,'landmark',false,'Tua Pek Kong Temple','Tua Pek Kong','Kuching''s oldest Taoist temple (1843), famed for feng shui facing the river bend.','Climb the steps politely and admire the twin dragon ridge carvings on the roof.',st_setsrid(st_makepoint(110.3487,1.5578),4326)::geography,75,200,false,'c0000001-0000-4000-8000-000000000005',120),
  ('p0000001-0000-4000-8000-000000000006','m0000001-0000-4000-8000-000000000001','partner',false,'Tenun Pua Weaving Studio','Tenun Pua','Intimate artisan gallery showcasing Iban hand-woven pua kumbu textiles and natural dyes.','Ask the weaver about the hornbill motif — each pattern carries an ancestral story.',st_setsrid(st_makepoint(110.3462,1.5582),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000006',150),
  ('p0000001-0000-4000-8000-000000000007','m0000001-0000-4000-8000-000000000002','partner',true,'Sape Music Workshop','Sape Workshop','Hidden upper-floor luthier studio crafting traditional Orang Ulu boat-lutes.','Step upstairs when you hear resonant string plucking — visitors can try a 3-note chord!',st_setsrid(st_makepoint(110.3470,1.5586),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000007',200),
  ('p0000001-0000-4000-8000-000000000008','m0000001-0000-4000-8000-000000000003','partner',false,'Kopitiam Carpenter','Kopitiam Carpenter','Marble-topped heritage coffee shop serving charcoal kaya toast and thick Sarawak kopi.','Drop by Tue–Thu 2:30–5 PM for 2X Lure XP and freshly steamed kuih.',st_setsrid(st_makepoint(110.3455,1.5576),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000008',150),
  ('p0000001-0000-4000-8000-000000000009','m0000001-0000-4000-8000-000000000004','partner',false,'Kek Lapis Corner','Kek Lapis Corner','Family-run Sarawak layer cake atelier baking fragrant butter-rich loaves daily.','Sample the Masam Manis and Cheese Horlicks before picking your gift box.',st_setsrid(st_makepoint(110.3465,1.5584),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000009',150),
  ('p0000001-0000-4000-8000-000000000010','m0000001-0000-4000-8000-000000000005','partner',false,'Rempah Spice House (India St)','Rempah Spice','Aromatic pedestrian-mall spice merchant trading single-origin Sarawak pepper since 1968.','Smell the freshly milled creamy white pepper — Sarawak''s culinary crown jewel.',st_setsrid(st_makepoint(110.3430,1.5585),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000010',150),
  ('p0000001-0000-4000-8000-000000000011','m0000001-0000-4000-8000-000000000006','partner',true,'Gerai Laksa Mak Su','Laksa Mak Su','Tucked-away backlane stall simmering 20-spice Sarawak laksa paste from dawn.','Squeeze both calamansi halves and swirl in Mak Su''s homemade sambal belacan!',st_setsrid(st_makepoint(110.3440,1.5571),4326)::geography,75,200,false,'c0000001-0000-4000-8000-000000000011',200),
  ('p0000001-0000-4000-8000-000000000012','m0000001-0000-4000-8000-000000000007','partner',false,'Old Courthouse Café','Courthouse Café','Breezy heritage courtyard café pouring specialty Borneo pour-overs and local pastries.','Weekday afternoons 2–5 PM unlock 2X XP — ideal rainy-day coffee stop.',st_setsrid(st_makepoint(110.3451,1.5594),4326)::geography,75,200,true,'c0000001-0000-4000-8000-000000000012',150)
on conflict (id) do nothing;

-- Standee QR codes for partner places
insert into place_qr_codes (place_id, code) values
  ('p0000001-0000-4000-8000-000000000006','pua-studio-qr01'),
  ('p0000001-0000-4000-8000-000000000007','sape-music-qr02'),
  ('p0000001-0000-4000-8000-000000000008','kopi-carp-qr03'),
  ('p0000001-0000-4000-8000-000000000009','kek-lapis-qr04'),
  ('p0000001-0000-4000-8000-000000000010','rempah-sp-qr05'),
  ('p0000001-0000-4000-8000-000000000011','laksa-msu-qr06'),
  ('p0000001-0000-4000-8000-000000000012','courthouse-qr07')
on conflict (place_id) do nothing;

-- 2 Quests
insert into quests (id, slug, title, description, city, category, est_minutes, difficulty, required_stops, completion_bonus_xp, is_published) values
  ('q0000001-0000-4000-8000-000000000001','kuching-heritage-quest','Kuching Heritage Quest','Trace Brooke-era riverfronts, Chinatown shophouses, ancient temples, and living Sarawakian craft studios. Complete 5 stops to earn the Heritage Trail bonus.','Kuching','heritage',120,'Easy',5,200,true),
  ('q0000001-0000-4000-8000-000000000002','kuching-food-hunter','Kuching Food Hunter','Hunt down charcoal-toasted kopitiam classics, Sarawak pepper, rainbow kek lapis, and hidden-alley laksa. Complete 4 stops for the Foodie completion bonus.','Kuching','food',95,'Easy',4,200,true)
on conflict (slug) do nothing;

-- Quest Stops
insert into quest_stops (quest_id, place_id, step_order, clue_text, is_rainy_day_pick) values
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000001',1,'Begin where wooden tambang boats glide across the Sarawak River.',false),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000002',2,'Walk west to the whitewashed 1879 riverside watchtower.',false),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000003',3,'Cross Main Bazaar into the shaded white colonnade courtyard.',true),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000004',4,'Pass beneath the red Chinatown archway onto historic Carpenter Street.',false),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000005',5,'Follow the scent of sandalwood to the crimson river-bend temple.',false),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000006',6,'Step indoors to discover hand-dyed Iban pua kumbu looms.',true),
  ('q0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000007',7,'Listen for quiet rainforest strings hidden near Upper China Street (reveals within 200m).',true),

  ('q0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000008',1,'Start with charcoal-roasted kopi at the marble tables on Carpenter Street.',true),
  ('q0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000009',2,'Follow the buttery pandan aroma to the rainbow layer cake counter.',true),
  ('q0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000010',3,'Stroll down covered India Street Mall to the heritage pepper sacks.',true),
  ('q0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000011',4,'Track down the hidden backlane Sarawak laksa stall (reveals within 200m).',false),
  ('q0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000012',5,'Finish with specialty Borneo coffee inside the Old Courthouse veranda.',true)
on conflict (quest_id, place_id) do nothing;

-- Active Offers (one per partner)
insert into offers (id, merchant_id, place_id, offer_type, headline, terms, discount_value, daily_cap, max_per_user, voucher_valid_days, is_active) values
  ('o0000001-0000-4000-8000-000000000001','m0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000006','percent_off','15% off woven pua bookmark or pouch','Valid on in-studio handmade crafts. One per visitor.','15%',25,1,7,true),
  ('o0000001-0000-4000-8000-000000000002','m0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000007','secret_menu','Priority slot in the next sape session','Includes 10-min hands-on mini lesson with resident luthier.','VIP',15,1,7,true),
  ('o0000001-0000-4000-8000-000000000003','m0000001-0000-4000-8000-000000000003','p0000001-0000-4000-8000-000000000008','free_item','Free Teh Tarik with any toast set','Dine-in only. Show live counter verification at payment.','MYR 4.50',25,1,7,true),
  ('o0000001-0000-4000-8000-000000000004','m0000001-0000-4000-8000-000000000004','p0000001-0000-4000-8000-000000000009','free_item','Free kuih with any kek lapis box','Valid on full or mini box purchases.','MYR 5.00',30,1,7,true),
  ('o0000001-0000-4000-8000-000000000005','m0000001-0000-4000-8000-000000000005','p0000001-0000-4000-8000-000000000010','free_item','Free Sarawak pepper sampler','With any MYR 15 spice purchase.','MYR 6.00',25,1,7,true),
  ('o0000001-0000-4000-8000-000000000006','m0000001-0000-4000-8000-000000000006','p0000001-0000-4000-8000-000000000011','free_item','Extra prawns on your Sarawak laksa','Valid on regular or special bowl while stocks last.','MYR 4.00',20,1,7,true),
  ('o0000001-0000-4000-8000-000000000007','m0000001-0000-4000-8000-000000000007','p0000001-0000-4000-8000-000000000012','free_item','Free cookie with any coffee','Valid for hot or iced specialty coffee orders.','MYR 6.50',25,1,7,true)
on conflict (id) do nothing;

-- Off-Peak Lure Windows (MYT)
insert into lure_windows (id, place_id, label, days_of_week, start_time, end_time, xp_multiplier, is_enabled) values
  ('l0000001-0000-4000-8000-000000000001','p0000001-0000-4000-8000-000000000008','Tue–Thu 2:30–5 PM',array[2,3,4]::smallint[],'14:30','17:00',2.0,true),
  ('l0000001-0000-4000-8000-000000000002','p0000001-0000-4000-8000-000000000012','Weekday afternoons 2–5 PM',array[1,2,3,4,5]::smallint[],'14:00','17:00',2.0,true)
on conflict (id) do nothing;
