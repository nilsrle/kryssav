-- Løpende godkjenning (1.69.0): delvis innsending holder uken åpen, ubetalte utbetalinger
-- for samme uke og betaler slås sammen, betalte utbetalinger røres ikke, og annen betaler
-- får egen rad. Kjøres i en transaksjon som rulles tilbake så testen kan kjøres både direkte
-- og etter migreringstest.

begin;

select test.ok(exists(
  select 1 from pg_indexes
  where schemaname = 'public' and tablename = 'payouts' and indexname = 'payouts_period_unpaid'
), 'Partiell indeks payouts_period_unpaid finnes');

create temporary table dag29 on commit drop as
  select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag29 to authenticated;

insert into public.families (id, name) values ('f-29', 'Familien Løpende');
insert into public.adults (family_id, id, name, position) values
  ('f-29', 'mor-29', 'Mor', 0),
  ('f-29', 'far-29', 'Far', 1);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'noah', 'f-29', 'Noah', 0, d, 7, 6, 25, 3, 'mor-29' from dag29;
insert into public.chores (id, family_id, child_id, title, amount_kr, position) values
  ('l29-1', 'f-29', 'noah', 'Rydd rommet', 30, 0),
  ('l29-2', 'f-29', 'noah', 'Tøm oppvaskmaskinen', 20, 1),
  ('l29-3', 'f-29', 'noah', 'Støvsug gangen', 40, 2);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-29', 'forelder@lopende.no', 'parent', 'Mor', null),
  ('f-29', 'noah@lopende.no', 'child', 'Noah', 'noah');
insert into auth.users (id, email, email_confirmed_at) values
  ('29292929-0000-0000-0000-000000000001', 'forelder@lopende.no', now()),
  ('29292929-0000-0000-0000-000000000002', 'noah@lopende.no', now());

-- Begge får roller, uken opprettes, og varsler slås på.
set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Forelder i f-29 får rolle');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/f29-mor', 'B' || repeat('a', 86), repeat('Q', 22));
reset role;
select test.logout();

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Noah får rolle');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/f29-noah', 'B' || repeat('b', 86), repeat('R', 22));
select public.child_action('maintain', '{}'::jsonb);

-- 1. Delvis innsending (1 av 3 oppgaver): resten forblir åpen, uken stenges ikke, krav fryses ikke.
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-noah_' || d || '-l29-1' from dag29), 'checked', true));
select public.child_action('submit_week', jsonb_build_object(
  'period_id', (select 'noah_' || d from dag29)));
reset role;
select test.logout();

select test.ok((select status from public.chore_instances where chore_id = 'l29-1') = 'pending', 'Første oppgave venter på godkjenning');
select test.ok((select count(*) from public.chore_instances where child_id = 'noah' and status = 'open') = 2, 'De to andre oppgavene er fortsatt åpne');
select test.ok((select not closed and not requirements_frozen from public.periods where child_id = 'noah'), 'Uken er fortsatt åpen og ikke fryst ved delvis innsending');
select test.ok(exists (
  select 1 from public.push_outbox
  where family_id = 'f-29' and title = 'Noah har sendt inn 1 oppgave' and body = '1 oppgave venter på godkjenning.'
), 'Foreldre får varsel om delvis innsending');

-- 2. Første godkjenning (30 kr, ingen bonus ennå, med takk).
set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-noah_' || d || '-del1',
    'period_id', 'noah_' || d,
    'amount_kr', 30, 'bonus_kr', 0, 'chore_kr', 30,
    'payer', 'mor-29',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Rydd rommet', 'amountKr', 30)),
    'thanks', 'Bra start!'
  ) from dag29),
  (select array['i-noah_' || d || '-l29-1'] from dag29)
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-29') = 1, 'Én ubetalt utbetaling etter første godkjenning');
select test.ok(exists (
  select 1 from public.push_outbox
  where child_id = 'noah' and title = 'Oppgave godkjent'
    and body = 'Så fint! Du fikk 30 kr. Åpne appen, du har fått en hilsen.'
), 'Noah får varsel «Oppgave godkjent» når åpne oppgaver gjenstår');

-- 3. Andre innsending (resterende 2 av 3): krav fryses, men uken stenges fortsatt ikke.
set role authenticated;
select test.login('29292929-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-noah_' || d || '-l29-2' from dag29), 'checked', true));
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-noah_' || d || '-l29-3' from dag29), 'checked', true));
select public.child_action('submit_week', jsonb_build_object(
  'period_id', (select 'noah_' || d from dag29)));
reset role;
select test.logout();

select test.ok((select not closed and requirements_frozen from public.periods where child_id = 'noah'),
  'Når alle oppgaver er sendt inn, fryses kravene mens uken forblir åpen');
select test.ok(exists (
  select 1 from public.push_outbox
  where family_id = 'f-29' and title = 'Noah har sendt inn uken' and body = '2 oppgaver venter på godkjenning.'
), 'Foreldre får «har sendt inn uken» når ingen åpne oppgaver gjenstår');

-- 4. Andre godkjenning for samme ubetalte betaler (60 kr + 25 kr bonus = 85 kr, uten ny takk):
-- slås sammen i eksisterende ubetalt utbetaling, beholder «Bra start!».
set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-noah_' || d || '-del2',
    'period_id', 'noah_' || d,
    'amount_kr', 85, 'bonus_kr', 25, 'chore_kr', 60,
    'payer', 'mor-29',
    'detail', jsonb_build_array(
      jsonb_build_object('title', 'Tøm oppvaskmaskinen', 'amountKr', 20),
      jsonb_build_object('title', 'Støvsug gangen', 'amountKr', 40)
    ),
    'thanks', ''
  ) from dag29),
  (select array['i-noah_' || d || '-l29-2', 'i-noah_' || d || '-l29-3'] from dag29)
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-29') = 1,
  'Andre godkjenning for samme betaler slås sammen til én rad');
select test.ok((
  select amount_kr = 115 and chore_kr = 90 and bonus_kr = 25
    and jsonb_array_length(detail) = 3 and thanks = 'Bra start!' and not paid
  from public.payouts where family_id = 'f-29'
), 'Sammenslått utbetaling summerer oppgaver, bonus, detaljer og beholder forrige takk');
select test.ok((select bonus_awarded from public.periods where child_id = 'noah'), 'Bonus er markert utdelt');
select test.ok(exists (
  select 1 from public.push_outbox
  where child_id = 'noah' and title = 'Uken er godkjent' and body = 'Så fint! Du fikk 85 kr.'
), 'Noah får «Uken er godkjent» med beløpet for denne godkjenningen når ingen åpne oppgaver gjenstår');

-- 5. Markeres utbetalingen som betalt, røres den ikke ved neste godkjenning i samme uke (ny rad opprettes).
-- Samtidig verifiseres at et godkjent ekstraoppdrag kommer rett inn i den åpne uken.
update public.payouts set paid = true, paid_at = now() where family_id = 'f-29';
insert into public.missions (id, family_id, child_id, title, problem, solution, price_kr, amount_kr, status, decided_at)
  values ('m-29-1', 'f-29', 'noah', 'Vask sykkelen', '', 'Spyl og tørk', 50, 50, 'accepted', now());
select public.maintain_periods();
select test.ok((select instance_id is not null from public.missions where id = 'm-29-1'),
  'Godkjent ekstraoppdrag kommer rett inn mens uken er åpen');

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select instance_id from public.missions where id = 'm-29-1'), 'checked', true));
select public.child_action('submit_week', jsonb_build_object(
  'period_id', (select 'noah_' || d from dag29)));
reset role;
select test.logout();

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-noah_' || d || '-del3',
    'period_id', 'noah_' || d,
    'amount_kr', 50, 'bonus_kr', 0, 'chore_kr', 50,
    'payer', 'mor-29',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Vask sykkelen', 'amountKr', 50))
  ) from dag29),
  (select array[instance_id] from public.missions where id = 'm-29-1')
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-29') = 2,
  'Etter at forrige utbetaling er betalt, lager neste godkjenning en ny utbetalingsrad');
select test.ok((select amount_kr from public.payouts where family_id = 'f-29' and paid) = 115,
  'Betalt utbetaling er helt urørt');
select test.ok((select amount_kr = 50 and bonus_kr = 0 from public.payouts where family_id = 'f-29' and not paid),
  'Ny ubetalt utbetaling har 50 kr uten ny bonus');

-- 6. Annen betaler i samme uke får egen ubetalt utbetaling, og ny ikke-tom takk erstatter gammel ved sammenslåing.
update public.periods set payer_override = 'far-29' where child_id = 'noah';
insert into public.missions (id, family_id, child_id, title, problem, solution, price_kr, amount_kr, status, decided_at) values
  ('m-29-2', 'f-29', 'noah', 'Rake løv', '', 'Rake i hagen', 25, 25, 'accepted', now()),
  ('m-29-3', 'f-29', 'noah', 'Bære ved', '', 'Fylle vedkurven', 15, 15, 'accepted', now());
select public.maintain_periods();

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select instance_id from public.missions where id = 'm-29-2'), 'checked', true));
select public.child_action('submit_week', jsonb_build_object(
  'period_id', (select 'noah_' || d from dag29)));
reset role;
select test.logout();

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-noah_' || d || '-far1',
    'period_id', 'noah_' || d,
    'amount_kr', 25, 'bonus_kr', 0, 'chore_kr', 25,
    'payer', 'far-29',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Rake løv', 'amountKr', 25)),
    'thanks', 'Flott!'
  ) from dag29),
  (select array[instance_id] from public.missions where id = 'm-29-2')
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-29') = 3,
  'Annen betaler får egen utbetalingsrad');

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000002');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select instance_id from public.missions where id = 'm-29-3'), 'checked', true));
select public.child_action('submit_week', jsonb_build_object(
  'period_id', (select 'noah_' || d from dag29)));
reset role;
select test.logout();

set role authenticated;
select test.login('29292929-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object(
    'id', 'pay-noah_' || d || '-far2',
    'period_id', 'noah_' || d,
    'amount_kr', 15, 'bonus_kr', 0, 'chore_kr', 15,
    'payer', 'far-29',
    'detail', jsonb_build_array(jsonb_build_object('title', 'Bære ved', 'amountKr', 15)),
    'thanks', 'Super innsats!'
  ) from dag29),
  (select array[instance_id] from public.missions where id = 'm-29-3')
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-29') = 3,
  'Fars andre godkjenning slås sammen i fars ubetalte utbetaling');
select test.ok((
  select amount_kr = 40 and chore_kr = 40 and bonus_kr = 0
    and jsonb_array_length(detail) = 2 and thanks = 'Super innsats!'
  from public.payouts where family_id = 'f-29' and payer = 'far-29' and not paid
), 'Ny takk erstatter forrige takk ved sammenslåing');
select test.ok((
  select amount_kr = 50 from public.payouts where family_id = 'f-29' and payer = 'mor-29' and not paid
), 'Mors ubetalte utbetaling er urørt av fars godkjenninger');

rollback;
