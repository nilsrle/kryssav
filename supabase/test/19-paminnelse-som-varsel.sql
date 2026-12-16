-- Påminnelsen som varsel på telefonen (versjon 3 av varsler, fra 1.32.0). Familien Bakke (f-19) har de voksne
-- Siri og Tor og barna Liv og Odd. Påminnelsesjobben regner ut påminnelsene og sender dem til queue_reminders.
-- Sjekker at bare service-nøkkelen kan kalle den, at påminnelsen til barnet bare går til barnet, at påminnelsen
-- om betaling går til de voksne, at hver påminnelse kommer én gang, at den ikke merkes før noen har slått på
-- varsler, og at rader som ikke stemmer, hoppes over.

create temporary table idag19 as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on idag19 to authenticated, service_role;
create temporary table nokler19 as select 'B' || repeat('c', 86) as p256dh, repeat('S', 22) as auth;
grant select on nokler19 to authenticated, service_role;

select test.ok((select count(*) from public.push_outbox) = 0, 'Køen er tom før familien Bakke');
select test.ok((select count(*) from public.push_subscriptions) = 0, 'Ingen telefoner med varsler før familien Bakke');

insert into public.families (id, name) values ('f-19', 'Familien Bakke'), ('f-19s', 'Familien Slettet');
insert into public.adults (family_id, id, name, position) values
  ('f-19', 'siri', 'Siri', 0), ('f-19', 'tor', 'Tor', 1), ('f-19s', 'ulf', 'Ulf', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, payer_mode)
  values ('liv', 'f-19', 'Liv', 0, '2099-01-01', 7, 6, 'siri'), ('odd', 'f-19', 'Odd', 1, '2099-01-01', 7, 6, 'tor'),
    ('sverre', 'f-19s', 'Sverre', 0, '2099-01-01', 7, 6, 'ulf');
-- Én uke for hvert barn, med utbetalinger: Liv har én som ikke er betalt og én som er betalt, Odd én som
-- ikke er betalt.
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, menu_created, closed) values
  ('liv_2026-01-05', 'f-19', 'liv', '2026-01-05', '2026-01-11', 0, true, true),
  ('odd_2026-01-05', 'f-19', 'odd', '2026-01-05', '2026-01-11', 0, true, true);
insert into public.payouts (id, family_id, child_id, period_id, amount_kr, payer, paid) values
  ('pay-liv_2026-01-05-a', 'f-19', 'liv', 'liv_2026-01-05', 120, 'siri', false),
  ('pay-liv_2026-01-05-b', 'f-19', 'liv', 'liv_2026-01-05', 40, 'siri', true),
  ('pay-odd_2026-01-05-a', 'f-19', 'odd', 'odd_2026-01-05', 80, 'tor', false);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-19', 'siri@bakke.no', 'parent', 'Siri', null),
  ('f-19', 'liv@bakke.no', 'child', 'Liv', 'liv'),
  ('f-19', 'odd@bakke.no', 'child', 'Odd', 'odd');
insert into auth.users (id, email, email_confirmed_at) values
  ('19191919-0000-0000-0000-000000000001', 'siri@bakke.no', now()),
  ('19191919-0000-0000-0000-000000000002', 'liv@bakke.no', now()),
  ('19191919-0000-0000-0000-000000000003', 'odd@bakke.no', now());
-- Familien Slettet er slettet. Den får ingen påminnelser.
select set_config('fugl.family_deletion', 'f-19s', false);
update public.families set deleted_at = now(), deleted_by = 'Ulf' where id = 'f-19s';
select set_config('fugl.family_deletion', '', false);

-- Alle tre blir med i familien. Liv slår på varsler. Siri og Odd venter.
set role authenticated;
select test.login('19191919-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Siri får rolle');
-- En forelder kan ikke legge en påminnelse i køen.
select test.throws($$select public.queue_reminders('[]'::jsonb)$$, 'Siri kaller queue_reminders');
reset role;
select test.logout();
set role authenticated;
select test.login('19191919-0000-0000-0000-000000000003');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Odd får rolle');
reset role;
select test.logout();
set role authenticated;
select test.login('19191919-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Liv får rolle');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/liv', (select p256dh from nokler19), (select auth from nokler19));
-- Et barn kan ikke legge en påminnelse i køen, verken til seg selv eller til de voksne.
select test.throws($$select public.queue_reminders(jsonb_build_array(jsonb_build_object('kind', 'child', 'family_id', 'f-19',
  'child_id', 'liv', 'day', (select d from idag19), 'title', 'Falsk', 'body', 'påminnelse')))$$, 'Liv kaller queue_reminders');
reset role;
select test.logout();

-- Påminnelsesjobben (service_role). Listen har det jobben kan sende, og noe som ikke stemmer.
create temporary table runde19 (n int, svar jsonb);
grant select, insert on runde19 to service_role;
create temporary table liste19 as select jsonb_build_array(
  -- Påminnelsen til Liv.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'liv', 'day', d,
    'title', 'En liten påminnelse', 'body', 'Hei Liv! Du har fortsatt 2 oppgaver denne uken. Du rekker det.'),
  -- Den samme én gang til i samme liste.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'liv', 'day', d,
    'title', 'En liten påminnelse', 'body', 'To ganger'),
  -- Odd har ikke slått på varsler.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'odd', 'day', d,
    'title', 'Siste dag i uken', 'body', 'Hei Odd! I dag er siste dag i uken.'),
  -- Ida er i familien Lund, ikke Bakke.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'ida', 'day', d, 'title', 'Feil familie', 'body', ''),
  -- Feil dag, en dag som ikke er en dato, og ingen tittel.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'liv', 'day', d - 5, 'title', 'Gammel', 'body', ''),
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'liv', 'day', 'i går', 'title', 'Ikke en dato', 'body', ''),
  jsonb_build_object('kind', 'child', 'family_id', 'f-19', 'child_id', 'liv', 'day', d, 'title', '  ', 'body', 'Uten tittel'),
  -- En slettet familie og en familie som ikke finnes.
  jsonb_build_object('kind', 'child', 'family_id', 'f-19s', 'child_id', 'sverre', 'day', d, 'title', 'Slettet', 'body', ''),
  jsonb_build_object('kind', 'payer', 'family_id', 'f-ukjent', 'payout_ids', jsonb_build_array('pay-liv_2026-01-05-a'),
    'title', 'Ukjent familie', 'body', ''),
  -- Ukelønn som ikke er betalt. Den betalte er med ved en feil.
  jsonb_build_object('kind', 'payer', 'family_id', 'f-19', 'payout_ids',
    jsonb_build_array('pay-liv_2026-01-05-a', 'pay-liv_2026-01-05-b', 'pay-odd_2026-01-05-a'),
    'title', 'Ukelønn som ikke er betalt', 'body', 'Liv venter på 120 kr og Odd på 80 kr. Trykk «Marker som betalt» i appen når det er gjort.'),
  -- Ting som ikke er påminnelser.
  jsonb_build_object('kind', 'noe annet', 'family_id', 'f-19', 'title', 'Ukjent', 'body', ''),
  to_jsonb('tull'::text)
) as items from idag19;
grant select on liste19 to service_role;

set role service_role;
select test.login(null, 'service_role');
insert into runde19 select 1, public.queue_reminders((select items from liste19));
reset role;
select test.logout();

select test.ok((select svar from runde19 where n = 1) = '{"children": 1, "payers": 0}'::jsonb,
  'Første runde: Liv får påminnelsen. Ingen voksen har slått på varsler');
select test.ok((select array_agg(child_id order by child_id) from public.reminder_log where family_id = 'f-19') = array['liv'],
  'Bare Liv er merket som påminnet. Odd har ikke slått på varsler');
select test.ok((select day from public.reminder_log where child_id = 'liv') = (select d from idag19), 'Merket gjelder i dag');
select test.ok((select count(*) from public.pay_reminders where family_id = 'f-19') = 0,
  'Betalingen er ikke merket før en voksen har slått på varsler');
select test.ok((select array_agg(title || ' | ' || body || ' | ' || tab) from public.push_outbox where child_id = 'liv') = array[
  'En liten påminnelse | Hei Liv! Du har fortsatt 2 oppgaver denne uken. Du rekker det. | oppgaver'
], 'Liv får én påminnelse, med teksten fra jobben');
select test.ok((select count(*) from public.push_outbox) = 1, 'Ingenting annet i køen');

-- Siri og Odd slår på varsler. Neste kjøring sender det som ikke er sendt, og ingenting to ganger.
set role authenticated;
select test.login('19191919-0000-0000-0000-000000000001');
select public.save_push_subscription('https://web.push.apple.com/siri', (select p256dh from nokler19), (select auth from nokler19));
reset role;
select test.logout();
set role authenticated;
select test.login('19191919-0000-0000-0000-000000000003');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/odd', (select p256dh from nokler19), (select auth from nokler19));
reset role;
select test.logout();

set role service_role;
select test.login(null, 'service_role');
insert into runde19 select 2, public.queue_reminders((select items from liste19));
insert into runde19 select 3, public.queue_reminders((select items from liste19));
reset role;
select test.logout();

select test.ok((select svar from runde19 where n = 2) = '{"children": 1, "payers": 1}'::jsonb,
  'Andre runde: Odd og de voksne får påminnelsen, Liv får ikke en til');
select test.ok((select svar from runde19 where n = 3) = '{"children": 0, "payers": 0}'::jsonb,
  'Tredje runde: ingenting kommer to ganger');
select test.ok((select array_agg(child_id order by child_id) from public.reminder_log where family_id = 'f-19') = array['liv', 'odd'],
  'Liv og Odd er merket som påminnet');
select test.ok((select array_agg(payout_id order by payout_id) from public.pay_reminders where family_id = 'f-19')
  = array['pay-liv_2026-01-05-a', 'pay-odd_2026-01-05-a'], 'De to utbetalingene som ikke er betalt, er merket');
select test.ok(not exists (select 1 from public.reminder_log where family_id = 'f-19s')
  and not exists (select 1 from public.pay_reminders where family_id = 'f-19s'), 'Den slettede familien er ikke merket');
select test.ok((select array_agg(coalesce(child_id, family_id) || ' | ' || title || ' | ' || tab order by id) from public.push_outbox) = array[
  'liv | En liten påminnelse | oppgaver',
  'odd | Siste dag i uken | oppgaver',
  'f-19 | Ukelønn som ikke er betalt | penger'
], 'Køen har én påminnelse til hvert barn og én til de voksne');

-- En ny utbetaling som ikke er betalt, gir en ny påminnelse. De gamle står fortsatt som merket.
insert into public.payouts (id, family_id, child_id, period_id, amount_kr, payer, paid)
  values ('pay-liv_2026-01-05-c', 'f-19', 'liv', 'liv_2026-01-05', 30, 'siri', false);
set role service_role;
select test.login(null, 'service_role');
insert into runde19 select 4, public.queue_reminders(jsonb_build_array(jsonb_build_object('kind', 'payer', 'family_id', 'f-19',
  'payout_ids', jsonb_build_array('pay-liv_2026-01-05-a', 'pay-liv_2026-01-05-c'), 'title', 'Ukelønn som ikke er betalt', 'body', 'Liv venter på 150 kr.')));
-- En utbetaling fra en annen familie merkes ikke.
create temporary table andre19 as select count(*) as n from public.pay_reminders where family_id <> 'f-19';
grant select on andre19 to service_role;
insert into runde19 select 5, public.queue_reminders(jsonb_build_array(jsonb_build_object('kind', 'payer', 'family_id', 'f-19',
  'payout_ids', (select jsonb_agg(id) from public.payouts where family_id <> 'f-19'), 'title', 'Andres penger', 'body', '')));
reset role;
select test.logout();
select test.ok((select svar from runde19 where n = 4) = '{"children": 0, "payers": 1}'::jsonb, 'En ny utbetaling gir en ny påminnelse');
select test.ok((select svar from runde19 where n = 5) = '{"children": 0, "payers": 0}'::jsonb, 'En utbetaling fra en annen familie gir ingen påminnelse');
select test.ok((select count(*) from public.pay_reminders where family_id <> 'f-19') = (select n from andre19), 'Ingen andre familier er merket');

-- Feil i selve listen stopper kallet.
set role service_role;
select test.login(null, 'service_role');
select test.throws($$select public.queue_reminders('{"kind": "child"}'::jsonb)$$, 'Påminnelsene må være en liste');
select test.throws($$select public.queue_reminders(null)$$, 'Påminnelsene kan ikke mangle');
select test.throws($$select public.queue_reminders((select jsonb_agg(to_jsonb(n)) from generate_series(1, 1001) n))$$,
  'Høyst 1000 påminnelser i ett kall');
reset role;
select test.logout();

-- Sendefunksjonen: Livs og Odds påminnelser går bare til dem, og de to om betaling bare til Siri.
set role service_role;
select test.login(null, 'service_role');
create temporary table sendt19 as select * from public.push_take(100);
select test.ok((select count(*) from sendt19) = 4, 'Fire varsler: ett til hvert barn og to til Siri');
select test.ok((select array_agg(endpoint || ' | ' || title order by endpoint, title) from sendt19 where tab = 'oppgaver') = array[
  'https://fcm.googleapis.com/fcm/send/liv | En liten påminnelse',
  'https://fcm.googleapis.com/fcm/send/odd | Siste dag i uken'
], 'Hvert barn får bare sin egen påminnelse');
select test.ok((select array_agg(distinct endpoint) from sendt19 where tab = 'penger') = array['https://web.push.apple.com/siri'],
  'Påminnelsen om betaling går bare til Siri');
select test.ok((select bool_and(family_id = 'f-19') from sendt19), 'Alle varslene sier at de gjelder familien Bakke');
select test.ok(public.push_ack((select array_agg(distinct id) from sendt19)) = 4, 'Alle fire påminnelsene bekreftes');
reset role;
select test.logout();

-- Tilgangen: bare service-nøkkelen.
select test.ok(has_function_privilege('service_role', 'public.queue_reminders(jsonb)', 'execute'), 'Påminnelsesjobben kan kalle queue_reminders');
select test.ok(not has_function_privilege('authenticated', 'public.queue_reminders(jsonb)', 'execute'), 'Innloggede kan ikke kalle queue_reminders');
select test.ok(not has_function_privilege('anon', 'public.queue_reminders(jsonb)', 'execute'), 'anon kan ikke kalle queue_reminders');

-- Testene etter denne filen bruker ikke familien Bakke.
delete from public.push_subscriptions;
