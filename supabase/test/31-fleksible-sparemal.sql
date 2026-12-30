-- Fleksible sparemål (1.72.0): valgfritt startbeløp (start_kr), validering,
-- bakoverkompatibilitet når start_kr utelates, oppdatering og RLS.

begin;

select test.ok(exists(
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'goals' and column_name = 'start_kr'
), 'Kolonnen goals.start_kr finnes');

create temporary table dag31 on commit drop as
  select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag31 to authenticated;

insert into public.families (id, name) values ('f-31', 'Familien Spar');
insert into public.adults (family_id, id, name, position) values ('f-31', 'mor-31', 'Mor', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'mia31', 'f-31', 'Mia', 0, d, 7, 6, 0, 0, 'mor-31' from dag31;
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-31', 'mor@spar.no', 'parent', 'Mor', null),
  ('f-31', 'mia@spar.no', 'child', 'Mia', 'mia31');
insert into auth.users (id, email, email_confirmed_at) values
  ('31313131-0000-0000-0000-000000000001', 'mor@spar.no', now()),
  ('31313131-0000-0000-0000-000000000002', 'mia@spar.no', now());

set role authenticated;
select test.login('31313131-0000-0000-0000-000000000001');
select test.accept_invites();
select test.login('31313131-0000-0000-0000-000000000002');
select test.accept_invites();

-- Ugyldige startbeløp avvises.
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('title', 'Sykkel', 'target_kr', 500, 'start_kr', -10))$$,
  'helt tall fra 0 til 50 000', 'Negativt startbeløp avvises');
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('title', 'Sykkel', 'target_kr', 500, 'start_kr', 50001))$$,
  'helt tall fra 0 til 50 000', 'Startbeløp over 50 000 avvises');
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('title', 'Sykkel', 'target_kr', 500, 'start_kr', 'mye'))$$,
  'helt tall fra 0 til 50 000', 'Tekst som startbeløp avvises');
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('title', 'Sykkel', 'target_kr', 500, 'start_kr', '12.5'))$$,
  'helt tall fra 0 til 50 000', 'Desimaltall som startbeløp avvises');

-- Opprette mål med startbeløp (bursdagspenger).
select public.child_action('set_goal', jsonb_build_object('title', 'Sykkel', 'target_kr', 1000, 'start_kr', 350));
reset role;
select test.logout();

select test.ok((select start_kr = 350 and target_kr = 1000 and title = 'Sykkel'
  from public.goals where child_id = 'mia31' and ended_at is null), 'Målet ble lagret med start_kr = 350');

-- Eldre klient som oppdaterer mål uten start_kr i payload beholder eksisterende start_kr.
set role authenticated;
select test.login('31313131-0000-0000-0000-000000000002');
select public.child_action('set_goal', jsonb_build_object('title', 'Ny sykkel', 'target_kr', 1200));
reset role;
select test.logout();

select test.ok((select start_kr = 350 and target_kr = 1200 and title = 'Ny sykkel'
  from public.goals where child_id = 'mia31' and ended_at is null), 'Oppdatering uten start_kr beholder 350');

-- Oppdatering med nytt startbeløp og med tomt felt (nullstiller til 0).
set role authenticated;
select test.login('31313131-0000-0000-0000-000000000002');
select public.child_action('set_goal', jsonb_build_object('title', 'Ny sykkel', 'target_kr', 1200, 'start_kr', 500));
reset role;
select test.logout();
select test.ok((select start_kr from public.goals where child_id = 'mia31' and ended_at is null) = 500, 'Startbeløp oppdatert til 500');

set role authenticated;
select test.login('31313131-0000-0000-0000-000000000002');
select public.child_action('set_goal', jsonb_build_object('title', 'Ny sykkel', 'target_kr', 1200, 'start_kr', ''));
reset role;
select test.logout();
select test.ok((select start_kr from public.goals where child_id = 'mia31' and ended_at is null) = 0, 'Tomt start_kr nullstiller til 0');

-- Avslutte mål og lage nytt uten start_kr gir standard 0.
set role authenticated;
select test.login('31313131-0000-0000-0000-000000000002');
select public.child_action('end_goal', '{}'::jsonb);
select public.child_action('set_goal', jsonb_build_object('title', 'Hodetelefoner', 'target_kr', 600));
reset role;
select test.logout();
select test.ok((select start_kr from public.goals where child_id = 'mia31' and ended_at is null) = 0, 'Nytt mål uten start_kr starter på 0');

-- Forelder kan lese start_kr, men ikke endre det.
set role authenticated;
select test.login('31313131-0000-0000-0000-000000000001');
select test.ok((select count(*) from public.goals where child_id = 'mia31' and start_kr = 0) = 2, 'Forelderen ser målene og start_kr');
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('child_id', 'mia31', 'title', 'Juks', 'target_kr', 100, 'start_kr', 100))$$,
  'bare barnet', 'Forelderen kan ikke sette sparemål');
reset role;
select test.logout();

-- Check-begrensning i tabellen stopper ugyldig start_kr direkte også.
select test.throws($$insert into public.goals (id, family_id, child_id, title, target_kr, start_kr, ended_at) values ('g-neg', 'f-31', 'mia31', 'Test', 100, -1, now())$$,
  'Negativ start_kr stoppes av check-begrensning');
select test.throws($$insert into public.goals (id, family_id, child_id, title, target_kr, start_kr, ended_at) values ('g-big', 'f-31', 'mia31', 'Test', 100, 50001, now())$$,
  'For stor start_kr stoppes av check-begrensning');

rollback;
