-- Kjøres etter at schema.sql er kjørt på nytt oppå dataene fra de andre testene.
-- Ingenting av det familien har lagt inn, skal forsvinne eller tilbakestilles.

select test.ok((select amount_kr from public.chores where id = 'bad') = 95, 'Beløpet Nils endret, er beholdt');
select test.ok((select icon from public.chores where id = 'bad') = '🧽', 'Ikonet Nils valgte, er beholdt');
select test.ok((select bonus_amount from public.children where id = 'fugl') = 60, 'Bonusen er beholdt');
select test.ok((select reminder_weekday from public.children where id = 'fugl') = 3, 'Fugls påminnelse er beholdt');
select test.ok((select child_id from public.allowed_emails where family_id = 'f-1' and email = 'fugl@test.no') = 'fugl', 'Fugls konto er fortsatt koblet til Fugl');
select test.ok((select count(*) from public.members where family_id = 'f-1' and email in ('nils@test.no', 'fugl@test.no', 'ola@test.no')) = 3, 'Medlemmene er beholdt');
select test.ok((select role from public.members where family_id = 'f-1' and email = 'fugl@test.no') = 'child', 'Fugl er fortsatt barn');
select test.ok((select child_id from public.members where family_id = 'f-1' and email = 'fugl@test.no') = 'fugl', 'Fugls medlemskap er fortsatt koblet til Fugl');
select test.ok((select count(*) from public.allowed_emails where family_id = 'f-1' and email like '%@test.no') = 5, 'Familielisten er beholdt');

select test.ok((select count(*) from public.schema_version) = 1, 'Versjonen står i én rad');
select test.ok((select reminder_ran_at is not null from public.schema_version), 'Tidspunktet for siste påminnelse er beholdt');

-- Tilgangene skal også være riktige etter en ny kjøring.
set role anon;
select test.login(null, 'anon');
select test.throws('select public.maintain_periods()', 'anon kaller maintain_periods etter ny kjøring');
select test.throws('select count(*) from public.chores', 'anon leser oppgavene etter ny kjøring');
reset role;
select test.logout();

-- Ukeslønn, godkjenninger og slettinger fra 02-familiedata.sql.
select test.ok((select amount_kr from public.payouts where id like 'pay-%-test') = 145, 'Ukeslønnen er beholdt');
select test.ok((select paid from public.payouts where id like 'pay-%-test'), 'Ukeslønnen er fortsatt betalt');
select test.ok((select paid_at from public.payouts where id like 'pay-%-test') = '2026-12-04T18:00:00Z', 'Betalingstidspunktet er beholdt');
select test.ok((select thanks from public.payouts where id like 'pay-%-test') like 'Takk for%', 'Takken er beholdt');
select test.ok((select status from public.chore_instances where chore_id = 'bad') = 'approved', 'Godkjenningen er beholdt');
select test.ok(not exists (select 1 from public.chores where id = 'middag'), 'Slettet standardoppgave kommer ikke tilbake');
select test.ok(not exists (select 1 from public.allowed_emails where email like 'bytt-ut-%'), 'Eksempeladressene kommer ikke tilbake');

-- Barna fra 03-flere-barn.sql.
select test.ok((select count(*) from public.children where family_id = 'f-1') = 3, 'Alle barna er beholdt');
select test.ok((select child_id from public.allowed_emails where email = 'ola@test.no') = 'ola', 'Olas konto er fortsatt koblet til Ola');
select test.ok((select reminder_weekday from public.children where id = 'ola') = 2, 'Olas påminnelse er beholdt');
select test.ok((select child_id from public.chores where id = 'hund') = 'ola', 'Olas oppgave er fortsatt hans');
select test.ok((select child_id from public.chores where id = 'soppel') is null, 'Den felles oppgaven er fortsatt felles');
select test.ok((select child_id from public.chores where id = 'bad') = 'fugl', 'Fugls oppgave er fortsatt hennes');
select test.ok((select status from public.chore_instances where child_id = 'ola' and chore_id = 'soppel') = 'taken', 'Søppelet Fugl tok, er fortsatt tatt');
select test.ok((select status from public.chore_instances where child_id = 'ola' and chore_id = 'hund') = 'pending', 'Olas innsending venter fortsatt');
select test.ok((select count(*) from public.duty_checks where family_id = 'f-1') = 3, 'Pliktene er beholdt');
select test.ok((select count(*) from public.periods where id ~ '^\d{4}-\d{2}-\d{2}$') = 0, 'Ingen uke har gammel id');

-- Karis anbud og oppdrag fra 04-oppdrag.sql.
select test.ok((select count(*) from public.missions where child_id = 'kari') = 9, 'Anbudene er beholdt');
select test.ok((select status from public.missions where title = 'Male gjerdet') = 'rejected', 'Avslaget er beholdt');
select test.ok((select parent_note from public.missions where title = 'Male gjerdet') = 'Det gjør vi til våren.', 'Beskjeden er beholdt');
select test.ok((select status from public.chore_instances where title = 'Fikse knotten') = 'pending', 'Oppdraget som er sendt inn, venter fortsatt');
select test.ok((select count(*) from public.chore_instances where mission_id is not null and child_id = 'kari') = 1, 'Ingen oppdrag har kommet to ganger');

-- Familien Berg fra 06-familier.sql.
select test.ok((select count(*) from public.families where id in ('f-1', 'f-2')) = 2, 'Begge familiene er beholdt');
select test.ok((select name from public.families where id = 'f-1') = 'Mamma og Nils', 'Familien heter fortsatt Mamma og Nils');
select test.ok((select reminder_hour from public.families where id = 'f-1') = 18, 'Familiens påminnelse er beholdt');
select test.ok((select count(*) from public.children where family_id = 'f-2') = 2, 'Barna i Berg er fortsatt i Berg');
select test.ok((select family_id from public.chores where id = 'berg-felles') = 'f-2', 'Oppgaven i Berg er fortsatt i Berg');
select test.ok((select count(*) from public.members where email = 'fugl@test.no') = 2, 'Fugl er fortsatt med i begge familiene');
select test.ok((select child_id from public.members where family_id = 'f-2' and email = 'fugl@test.no') = 'fugl-berg', 'Fugl er fortsatt Fugl i Berg');
select test.ok(not exists (select 1 from public.chore_instances where chore_id = 'berg-felles' and family_id <> 'f-2'),
  'Den felles oppgaven i Berg er fortsatt bare i Berg');

-- De voksne fra 1.5.0.
select test.ok((select array_agg(name order by position) from public.adults where family_id = 'f-1') = array['Nils', 'Mamma'], 'De voksne i f-1 er beholdt');
select test.ok((select count(*) from public.adults where family_id = 'f-2') = 2, 'De voksne i Berg er beholdt');

-- Ukeslutt fra 07-ukeslutt.sql.
select test.ok((select auto_submit from public.families where id = 'f-1'), 'Valget om innsending ved ukeslutt er beholdt');
select test.ok(not (select auto_submit from public.families where id = 'f-4'), 'Valget er fortsatt av der det var av');
select test.ok((select status from public.chore_instances where child_id = 'lise' and chore_id = 'ferdig') = 'pending',
  'Innsendingen ved ukeslutt venter fortsatt');
select test.ok((select count(*) from public.goals where family_id <> 'f-6') = 3
    and (select count(*) from public.goals where family_id <> 'f-6' and ended_at is null) = 2,
  'Sparemålene er beholdt');
select test.ok((select count(*) from public.pay_reminders where family_id <> 'f-19') = 1, 'Loggen for betaling er beholdt');

-- Ingen varsler og grenser fra 10-varsler-og-grenser.sql. Fra 1.29.0 har ingen tabell emner for ntfy.
select test.ok((select array_agg(name order by position) from public.adults where family_id = 'f-6') = array['Mor', 'Far', 'Bestefar'],
  'De voksne i Vik er beholdt');
select test.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and column_name like 'ntfy%'),
  'Ingen kolonne for ntfy kommer tilbake');
select test.ok(to_regprocedure('public.send_ntfy(text[], text, text, text)') is null, 'send_ntfy kommer ikke tilbake');
select test.ok((select count(*) from test.ntfy) = 0, 'Databasen har ikke sendt noe varsel');
select test.ok((select count(*) from pg_constraint where conname like '%\_size\_check' and convalidated) = 8,
  'Grensene for størrelse er sjekket mot alle radene');
select test.ok((select count(*) from pg_trigger where tgname = 'guard_family_size') = 5, 'Grensene for antall er på plass');

-- Familier og koder fra 11-familier-og-koder.sql.
select test.ok((select open_families from public.app_settings), 'Nye familier er fortsatt slått på der det ble slått på');
select test.ok((select count(*) from public.families where created_by = 'cccccccc-0000-0000-0000-000000000001') = 3,
  'Familiene husker fortsatt hvem som opprettet dem');
select test.ok((select array_agg(user_id order by user_id) from public.members where via = 'code')
  = array['12121212-0000-0000-0000-000000000003'::uuid, 'cccccccc-0000-0000-0000-000000000003'::uuid],
  'Telefonene som logget inn med kode eller tall, er fortsatt med');
select test.ok((select count(*) from public.join_codes) = 20, 'Kodene er beholdt');
select test.ok((select count(*) from public.code_attempts) > 0, 'Forsøkene med kode er beholdt');
select test.ok((select count(*) from pg_index where indexrelid = 'public.members_family_email'::regclass and indpred is not null) = 1,
  'En e-post kan bare være med én gang i en familie, men flere telefoner uten e-post kan');

-- Familien Sky ble slettet i 12-sletting-og-invitasjoner.sql. Den er fortsatt slettet, og kan hentes tilbake.
select test.ok((select deleted_at is not null from public.families where id = (select id from test.slettet_familie)),
  'En slettet familie er fortsatt slettet etter ny kjøring');
select test.ok((select count(*) from public.deleted_members where family_id = (select id from test.slettet_familie)) = 1,
  'Medlemskapene i den slettede familien er tatt vare på');
select test.ok(not exists (select 1 from public.members where family_id = (select id from test.slettet_familie)),
  'Ingen har fått tilgang til den slettede familien');

-- PERF-07 (1.20.0): en kopi av bildet i en uke tømmes, og bildet står fortsatt på oppgaven.
select test.ok(not exists (select 1 from public.chore_instances where family_id = 'f-15' and instruction_image is not null),
  'Kopien av bildet i uken er tømt etter ny kjøring');
select test.ok((select instruction_image from public.chores where id = 'berg-seng') like 'data:image/%', 'Bildet står fortsatt på oppgaven etter ny kjøring');

-- Paringstall (1.22.0) fra 16-paringstall.sql: telefonen er fortsatt Mia, og tabellen er fortsatt stengt.
select test.ok((select child_id from public.members where user_id = '12121212-0000-0000-0000-000000000003')
  = (select c.id from public.children c join public.families f on f.id = c.family_id where f.name = 'Familien Tall'), 'Telefonen som ble koblet med tall, er fortsatt Mia');
select test.ok(not has_table_privilege('authenticated', 'public.pairings', 'select'), 'Tallene kan fortsatt ikke leses');
select test.ok(not has_function_privilege('anon', 'public.start_pairing()', 'execute'), 'anon får fortsatt ikke tall');
-- Fra 1.25.0 kan problemet i et anbud være tomt. Et eldre anbud beholder teksten sin.
select test.ok((select problem from public.missions where child_id = 'lea' and title = 'Hylla') = 'Hylla henger skjevt.', 'Et eldre anbud har fortsatt problemet');
select test.ok((select problem from public.missions where child_id = 'lea' and title = 'Gjerdet') = '', 'Et anbud uten problem er fortsatt tomt');
-- Varsler på telefonen (1.30.0) fra 17-varsler-pa-telefonen.sql: Bos telefoner er der fortsatt, og tilgangen
-- er like stengt etter ny kjøring.
select test.ok((select count(*) from public.push_subscriptions where user_id = '17171717-0000-0000-0000-000000000002') = 0,
  'Testen for varsler ryddet etter seg');
select test.ok(not has_table_privilege('authenticated', 'public.push_outbox', 'select'), 'Køen kan fortsatt ikke leses');
select test.ok(not has_table_privilege('authenticated', 'public.push_subscriptions', 'insert'), 'Telefonene kan fortsatt ikke skrives rett i tabellen');
select test.ok(not has_column_privilege('authenticated', 'public.push_subscriptions', 'p256dh', 'select'), 'Nøklene kan fortsatt ikke leses');
select test.ok(has_column_privilege('authenticated', 'public.push_subscriptions', 'endpoint', 'select'), 'Adressen til egne telefoner kan leses');
select test.ok(not has_function_privilege('authenticated', 'public.push_take(int)', 'execute'), 'Køen kan fortsatt bare tømmes av sendefunksjonen');
select test.ok(not has_function_privilege('authenticated', 'public.push_ack(bigint[])', 'execute'), 'Køen kan fortsatt bare bekreftes av sendefunksjonen');
select test.ok(has_function_privilege('service_role', 'public.push_ack(bigint[])', 'execute'), 'Sendefunksjonen kan fortsatt bekrefte køen');
-- Varsler til barna (1.31.0) fra 18-varsler-til-barna.sql: et varsel har fortsatt nøyaktig én mottaker, og
-- triggeren for svar på anbud er der én gang.
select test.ok((select count(*) from pg_constraint where conname = 'push_outbox_target') = 1, 'Kravet om én mottaker finnes én gang');
select test.ok(not exists (select 1 from pg_constraint where conname = 'push_outbox_check'), 'Det gamle kravet uten barn er borte');
select test.ok((select count(*) from pg_trigger where tgname = 'push_mission_answer') = 1, 'Varselet om svar på anbud finnes én gang');
select test.ok(not has_function_privilege('authenticated', 'public.queue_child_push(text, text, text, text)', 'execute'),
  'Varsler til barna kan fortsatt bare legges i kø av databasen');
-- Påminnelsen som varsel (1.32.0) fra 19-paminnelse-som-varsel.sql: merkene står, og bare påminnelsesjobben
-- kan legge påminnelser i køen.
select test.ok((select count(*) from public.reminder_log where family_id = 'f-19') = 2, 'Påminnelsene til Liv og Odd er fortsatt merket');
select test.ok((select count(*) from public.pay_reminders where family_id = 'f-19') = 3, 'Påminnelsene om betaling er fortsatt merket');
select test.ok(not has_function_privilege('authenticated', 'public.queue_reminders(jsonb)', 'execute'),
  'Påminnelsene kan fortsatt bare legges i kø av påminnelsesjobben');
select test.ok(has_function_privilege('service_role', 'public.queue_reminders(jsonb)', 'execute'), 'Påminnelsesjobben kan fortsatt kalle queue_reminders');
-- Pause for et barn (1.33.0) fra 20-pause.sql: uken som var på pause, er det fortsatt, og kravet om begge datoene
-- finnes én gang.
select test.ok((select paused from public.periods where id = 'hauge-ida_' || ((now() at time zone 'Europe/Oslo')::date - 7)),
  'Uken som var på pause, er fortsatt på pause');
select test.ok((select count(*) from pg_constraint where conname = 'children_pause_check') = 1, 'Kravet til pausen finnes én gang');
select test.ok((select count(*) from public.chore_instances where mission_id is not null and family_id = 'f-20') = 2,
  'Ingen ekstra oppgave har kommet to ganger hos familien Hauge');
select test.ok(
  (select qual from pg_policies where schemaname = 'public' and tablename = 'children' and policyname = 'children_read')
    like '%parent_families%',
  'Regelen for å lese et barn slipper en forelder gjennom på familien (RLS-01)'
);
select test.ok(exists(select 1 from pg_indexes where schemaname = 'kryssav_private' and indexname = 'feedback_pending_idx'),
  'Partiell indeks på uvarslede tilbakemeldinger består etter ny kjøring');
select test.ok(exists(select 1 from pg_indexes where schemaname = 'public' and indexname = 'payouts_period_unpaid'),
  'Partiell indeks på ubetalte utbetalinger består etter ny kjøring');
select test.ok(exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'chore_instances' and column_name = 'one_off'),
  'Kolonnen one_off på chore_instances består etter ny kjøring');
select test.ok(not has_function_privilege('anon', 'public.add_one_off_chore(text, text, text, int, text, jsonb)', 'execute'),
  'anon kan ikke kalle add_one_off_chore etter ny kjøring');
select test.ok(exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'goals' and column_name = 'start_kr'),
  'Kolonnen start_kr på goals består etter ny kjøring');
select test.ok(not has_function_privilege('anon', 'public.give_bonus(text, text, text, int, text, text)', 'execute'),
  'anon kan ikke kalle give_bonus etter ny kjøring');
select test.ok((select version from public.schema_version) = '1.76.0', 'Databasen er 1.76.0');
