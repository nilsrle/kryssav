-- Engangsoppgaver fra foreldre («Ekstrajobb denne uken», 1.70.0):
-- enkel og felles opprettelse, push-varsler til barna, felles «førstemann til mølla»,
-- sletting før innsending, sperre mot sletting etter innsending, tilgangskontroll,
-- ekskludering fra hel-uke-kravet og bevaring av one_off i week_tasks-visningen.

begin;

select test.ok(exists(
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'chore_instances' and column_name = 'one_off'
), 'Kolonnen chore_instances.one_off finnes');

create temporary table dag30 on commit drop as
  select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag30 to authenticated;

insert into public.families (id, name) values ('f-30', 'Familien Ekstra');
insert into public.adults (family_id, id, name, position) values ('f-30', 'mor-30', 'Mor', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'ada', 'f-30', 'Ada', 0, d, 7, 6, 30, 2, 'mor-30' from dag30
  union all
  select 'leo', 'f-30', 'Leo', 1, d, 7, 6, 0, 0, 'mor-30' from dag30
  union all
  -- Borte denne uken (starter neste uke): skal ikke få engangsoppgave.
  select 'borte', 'f-30', 'Borte', 2, d + 7, 7, 6, 0, 0, 'mor-30' from dag30;
insert into public.chores (id, family_id, child_id, title, amount_kr, position) values
  ('c30-rydd', 'f-30', 'ada', 'Rydd rommet', 30, 0);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-30', 'mor@ekstra.no', 'parent', 'Mor', null),
  ('f-30', 'ada@ekstra.no', 'child', 'Ada', 'ada'),
  ('f-30', 'leo@ekstra.no', 'child', 'Leo', 'leo');
insert into auth.users (id, email, email_confirmed_at) values
  ('30303030-0000-0000-0000-000000000001', 'mor@ekstra.no', now()),
  ('30303030-0000-0000-0000-000000000002', 'ada@ekstra.no', now()),
  ('30303030-0000-0000-0000-000000000003', 'leo@ekstra.no', now());

-- Roller og varsler på telefonene.
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Mor i f-30 får rolle');
reset role;
select test.logout();

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Ada får rolle');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/f30-ada', 'B' || repeat('a', 86), repeat('Q', 22));
reset role;
select test.logout();

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000003');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Leo får rolle');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/f30-leo', 'B' || repeat('b', 86), repeat('R', 22));
reset role;
select test.logout();

-- Tilgangskontroll: anon og barn kan ikke opprette eller slette ekstrajobber.
set role anon;
select test.login(null, 'anon');
select test.throws($$select public.add_one_off_chore('f-30', null, 'Klipp plenen', 80)$$, 'anon oppretter ekstrajobb');
select test.throws($$select public.delete_one_off_chore('f-30', 'e-ingen')$$, 'anon sletter ekstrajobb');
reset role;
select test.logout();

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select test.throws_with($$select public.add_one_off_chore('f-30', 'ada', 'Selvlagd', 500)$$,
  'bare en forelder', 'Barn kan ikke opprette ekstrajobb');
select test.throws_with($$select public.delete_one_off_chore('f-30', 'e-ingen')$$,
  'bare en forelder', 'Barn kan ikke fjerne ekstrajobb');
reset role;
select test.logout();

-- 1. Forelder legger ut felles ekstrajobb (p_child = null). Bare Ada og Leo (åpne uker) får den, ikke Borte.
create temporary table res30 (chore_id text) on commit drop;
grant insert, select on res30 to authenticated;

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select test.throws_with($$select public.add_one_off_chore('f-30', 'borte', 'Klipp plenen', 80)$$,
  'ingen åpen uke', 'Barn som er borte kan ikke få ekstrajobb denne uken');
select test.throws_with($$select public.add_one_off_chore('f-30', 'ada', '   ', 80)$$,
  'trenger et navn', 'Tomt navn avvises');
select test.throws_with($$select public.add_one_off_chore('f-30', 'ada', 'Test', -5)$$,
  'hele kroner', 'Negativt beløp avvises');

with created as (
  select public.add_one_off_chore('f-30', null, 'Klipp plenen', 80, 'Også bak garasjen', '["Klippet gresset", "Ryddet klipperen"]'::jsonb) as out
)
insert into res30 select out->>'chore_id' from created;
reset role;
select test.logout();

select test.ok((select count(*) from public.chores where family_id = 'f-30') = 1,
  'Engangsoppgave legges ikke inn i public.chores');
select test.ok((select count(*) from public.chore_instances where family_id = 'f-30' and one_off and shared) = 2,
  'Felles ekstrajobb opprettes for de to barna med åpen uke');
select test.ok((select count(*) from public.push_outbox where child_id in ('ada', 'leo')
  and title = 'Ny felles ekstrajobb' and body = 'Klipp plenen: 80 kr. Førstemann tar den!') = 2,
  'Begge barna får varsel om felles ekstrajobb');

-- Ada huker av felles ekstrajobb -> Leo får status taken. Ada angrer -> Leo åpnes igjen.
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-ada_' || d || '-' || (select chore_id from res30) from dag30), 'checked', true));
reset role;
select test.logout();

select test.ok((select status = 'taken' and taken_by = 'ada' from public.chore_instances where child_id = 'leo' and one_off),
  'Når Ada tar felles ekstrajobb, blir den tatt hos Leo');

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-ada_' || d || '-' || (select chore_id from res30) from dag30), 'checked', false));
reset role;
select test.logout();

select test.ok((select status = 'open' and taken_by is null from public.chore_instances where child_id = 'leo' and one_off),
  'Når Ada angrer felles ekstrajobb, åpnes den igjen hos Leo');

-- Forelder fjerner åpen felles ekstrajobb -> forsvinner hos begge barna.
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select public.delete_one_off_chore('f-30', (select chore_id from res30));
reset role;
select test.logout();

select test.ok((select count(*) from public.chore_instances where family_id = 'f-30' and one_off) = 0,
  'Sletting av felles ekstrajobb fjerner den hos begge barna');

-- 2. Personlig ekstrajobb for Ada: varsel, løpende innsending, sperre mot sletting etter innsending, bonus teller med.
delete from res30;
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
with created as (
  select public.add_one_off_chore('f-30', 'ada', 'Tøm bilen', 40) as out
)
insert into res30 select out->>'chore_id' from created;
reset role;
select test.logout();

select test.ok((select not shared and one_off from public.chore_instances where child_id = 'ada' and one_off),
  'Personlig ekstrajobb er ikke felles');
select test.ok(exists(
  select 1 from public.push_outbox
  where child_id = 'ada' and title = 'Ny ekstrajobb denne uken'
    and body = 'Tøm bilen: 40 kr. Den ligger i listen din nå.'
), 'Ada får varsel om personlig ekstrajobb');

-- Ada sender inn bare ekstrajobben -> kan ikke lenger slettes, men uken kvalifiserer ikke som hel uke (sløyfe krever 1 hel uke).
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-ada_' || d || '-' || (select chore_id from res30) from dag30), 'checked', true));
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'ada_' || d from dag30)));
reset role;
select test.logout();

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select test.throws_with($$select public.delete_one_off_chore('f-30', (select chore_id from res30))$$,
  'allerede sendt inn', 'Sendt inn ekstrajobb kan ikke fjernes');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-ada_' || d || '-ekstra', 'period_id', 'ada_' || d,
    'amount_kr', 40, 'bonus_kr', 0, 'chore_kr', 40, 'payer', 'mor-30',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Tøm bilen', 'amountKr', 40))
  ) from dag30),
  (select array['i-ada_' || d || '-' || (select chore_id from res30)] from dag30)
);
reset role;
select test.logout();

-- Ada har godkjent ekstrajobben, men ikke den faste oppgaven -> får ikke sløyfe (1 hel uke).
set role authenticated;
select test.login('30303030-0000-0000-0000-000000000002');
select test.throws_with($$select public.child_action('set_bird', '{"name":"Pip","outfit":"bow","quiet":false}'::jsonb)$$,
  'velg et antrekk du har fått', 'Bare ekstrajobb gir ikke hel uke for antrekk');
-- Når Ada også fullfører sin faste oppgave (og får den godkjent), teller bonusen (2 godkjente oppgaver!) og sløyfen låses opp.
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-ada_' || d || '-c30-rydd' from dag30), 'checked', true));
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'ada_' || d from dag30)));
reset role;
select test.logout();

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-ada_' || d || '-fast', 'period_id', 'ada_' || d,
    'amount_kr', 60, 'bonus_kr', 30, 'chore_kr', 30, 'payer', 'mor-30',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Rydd rommet', 'amountKr', 30))
  ) from dag30),
  (select array['i-ada_' || d || '-c30-rydd'] from dag30)
);
reset role;
select test.logout();

select test.ok((select amount_kr = 100 and bonus_kr = 30 from public.payouts where family_id = 'f-30'),
  'Ekstrajobb + fast oppgave gir ukebonus og slås sammen til 100 kr');

-- 3. week_tasks bevarer one_off = true også for lukkede historiske uker.
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, menu_created, closed, requirements_frozen)
  values ('ada_2025-01-06', 'f-30', 'ada', '2025-01-06', '2025-01-12', 0, true, true, true);
insert into public.chore_instances (id, family_id, period_id, child_id, chore_id, origin_period_id, title, amount_kr, one_off, status, checked, submitted_on)
  values ('i-ada_2025-01-06-e-hist1', 'f-30', 'ada_2025-01-06', 'ada', 'e-hist1', 'ada_2025-01-06', 'Måke snø', 50, true, 'approved', true, '2025-01-10');

set role authenticated;
select test.login('30303030-0000-0000-0000-000000000001');
select test.ok((
  select (tasks->0->>'one_off')::boolean
  from public.week_tasks
  where period_id = 'ada_2025-01-06'
), 'week_tasks bevarer one_off = true på lukkede historiske uker');
reset role;
select test.logout();

rollback;
