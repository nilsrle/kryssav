-- Spontan påskjønnelse («Gi en bonus», 1.73.0): validering, sammenslåing i ubetalt utbetaling,
-- ny utbetaling for annen betaler / etter betaling, barn uten uke, varsel uten hilsen og tilgangskontroll.

begin;

create temporary table dag32 on commit drop as
  select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag32 to authenticated;

insert into public.families (id, name) values ('f-32', 'Familien Bonus'), ('f-32b', 'Annen Familie');
insert into public.adults (family_id, id, name, position) values
  ('f-32', 'mamma-32', 'Mamma', 0),
  ('f-32', 'pappa-32', 'Pappa', 1),
  ('f-32b', 'mor-32b', 'Mor', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'sofie32', 'f-32', 'Sofie', 0, d, 7, 6, 40, 2, 'mamma-32' from dag32
  union all
  -- Barn med ankerdato i fremtiden (ingen uke som har startet ennå).
  select 'ny32', 'f-32', 'Ny', 1, d + 14, 7, 6, 0, 0, 'mamma-32' from dag32;
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-32', 'mamma@bonus.no', 'parent', 'Mamma', null),
  ('f-32', 'sofie@bonus.no', 'child', 'Sofie', 'sofie32'),
  ('f-32b', 'mor@annen.no', 'parent', 'Mor', null);
insert into auth.users (id, email, email_confirmed_at) values
  ('32323232-0000-0000-0000-000000000001', 'mamma@bonus.no', now()),
  ('32323232-0000-0000-0000-000000000002', 'sofie@bonus.no', now()),
  ('32323232-0000-0000-0000-000000000003', 'mor@annen.no', now());

set role authenticated;
select test.login('32323232-0000-0000-0000-000000000001');
select test.accept_invites();
select test.login('32323232-0000-0000-0000-000000000002');
select test.accept_invites();
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/f32-sofie', 'B' || repeat('a', 86), repeat('Q', 22));
select test.login('32323232-0000-0000-0000-000000000003');
select test.accept_invites();

-- Barn og forelder i annen familie kan ikke gi bonus.
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', 'Hjalp til', 30, 'mamma-32', '')$$,
  'bare en forelder kan gi bonus', 'Forelder i annen familie avvises');
select test.login('32323232-0000-0000-0000-000000000002');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', 'Hjalp til', 30, 'mamma-32', '')$$,
  'bare en forelder kan gi bonus', 'Barnet kan ikke gi seg selv bonus');

-- Validering som forelder.
select test.login('32323232-0000-0000-0000-000000000001');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', '  ', 30, 'mamma-32', '')$$,
  'hva bonusen er for', 'Tom begrunnelse avvises');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', repeat('a', 81), 30, 'mamma-32', '')$$,
  '80 tegn', 'For lang begrunnelse avvises');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', 'Hjalp til', 0, 'mamma-32', '')$$,
  '1 til 10 000', '0 kr avvises');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', 'Hjalp til', 10001, 'mamma-32', '')$$,
  '1 til 10 000', 'Over 10 000 kr avvises');
select test.throws_with($$select public.give_bonus('f-32', 'sofie32', 'Hjalp til', 30, 'ukjent', '')$$,
  'finnes ikke i familien', 'Ukjent betaler avvises');
select test.throws_with($$select public.give_bonus('f-32', 'ukjent-barn', 'Hjalp til', 30, 'mamma-32', '')$$,
  'fant ikke barnet', 'Ukjent barn avvises');

-- Første bonus oppretter en utbetaling i barnets pågående uke og legger varsel i kø (uten hilsen-teksten).
select test.ok(
  (public.give_bonus('f-32', 'sofie32', 'Hjalp lillebror med leksene', 30, 'mamma-32', 'Hemmelig hilsen 32')->>'merged')::boolean = false,
  'Første bonus lager ny utbetaling'
);
-- Andre bonus fra samme betaler i samme uke slår seg inn i den ubetalte utbetalingen.
select test.ok(
  (public.give_bonus('f-32', 'sofie32', 'Ryddet gangen', 20, null, '')->>'merged')::boolean = true,
  'Andre bonus for samme betaler slår seg sammen'
);
-- Bonus fra annen betaler oppretter egen utbetaling.
select test.ok(
  (public.give_bonus('f-32', 'sofie32', 'Bar ut søppel', 25, 'pappa-32', '')->>'merged')::boolean = false,
  'Annen betaler får egen utbetaling'
);
-- Barn uten påbegynt uke får bonus under bonus-<barn>_<dag>.
select test.ok(
  left(public.give_bonus('f-32', 'ny32', 'Snill i dag', 15, 'mamma-32', '')->>'period_id', 11) = 'bonus-ny32_',
  'Barn uten uke får bonus-periode'
);

reset role;
select test.logout();

select test.ok(
  (select amount_kr = 50 and bonus_kr = 50 and chore_kr = 0 and jsonb_array_length(detail) = 2 and thanks = 'Hemmelig hilsen 32'
   from public.payouts where child_id = 'sofie32' and payer = 'mamma-32'),
  'Sammenslått bonus har riktig sum, to linjer og bevart hilsen'
);
select test.ok(
  (select amount_kr = 25 and bonus_kr = 25 and chore_kr = 0
   from public.payouts where child_id = 'sofie32' and payer = 'pappa-32'),
  'Pappas bonus er egen utbetaling'
);
select test.ok(
  not exists (select 1 from public.periods where child_id = 'sofie32' and bonus_awarded),
  'Spontan bonus markerer ikke ukens oppgavebonus som utdelt'
);
select test.ok(
  exists (select 1 from public.push_outbox where child_id = 'sofie32' and title = 'Du fikk en bonus!' and body like '%30 kr%' and body like '%hilsen%' and body not like '%Hemmelig hilsen 32%'),
  'Varsel til barnet ble lagt i kø uten å røpe selve hilsen-teksten'
);

-- Anon har ikke tilgang til give_bonus.
set role anon;
select test.login(null, 'anon');
select test.throws($$select public.give_bonus('f-32', 'sofie32', 'Hjalp', 10, 'mamma-32', '')$$, 'anon kan ikke kalle give_bonus');
reset role;
select test.logout();

rollback;
