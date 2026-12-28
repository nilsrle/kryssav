begin;
-- Indekser for 30-minuttersjobben og globalt tak finnes.
select test.ok(exists(
  select 1 from pg_indexes
  where schemaname = 'kryssav_private' and tablename = 'feedback' and indexname = 'feedback_pending_idx'
), 'Partiell indeks for uvarslede tilbakemeldinger finnes');
select test.ok(exists(
  select 1 from pg_indexes
  where schemaname = 'kryssav_private' and tablename = 'feedback' and indexname = 'feedback_created_idx'
), 'Indeks på opprettelsestidspunkt for tilbakemeldinger finnes');

-- Gjensending med samme UUID skal ikke bruke opp timens kvote på 5 meldinger.
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000002');
select test.ok(public.submit_feedback('28000000-0000-0000-0000-000000000001','f-26','idea','Første',false,'123','ios','Safari') = 'ok', 'Første melding godtas');
select test.ok(public.submit_feedback('28000000-0000-0000-0000-000000000001','f-26','idea','Første',false,'123','ios','Safari') = 'ok', 'Retry 1 godtas') from generate_series(1, 6);
select test.ok(public.submit_feedback(gen_random_uuid(),'f-26','idea','Melding ' || n,false,'123','ios','Safari') = 'ok', 'Melding ' || (n + 1) || ' har fortsatt kvote etter retries') from generate_series(1, 4) as n;
select test.ok(public.submit_feedback(gen_random_uuid(),'f-26','idea','Sjette',false,'123','ios','Safari') = 'limit', 'Sjette unike melding stoppes av brukerkvote');
reset role;

-- Globalt tak på 200 meldinger i timen stopper nye meldinger fra andre brukere.
insert into kryssav_private.feedback (id, sender_role, page, topic, message, app_version, device, browser)
  select gen_random_uuid(), 'child', 'Meg', 'other', 'Fyll ' || n, '123', 'ios', 'Safari'
  from generate_series(1, 195) as n;
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000001');
select test.ok(public.submit_feedback(gen_random_uuid(),'f-26','bug','Over tak',false,'123','desktop','Chrome') = 'limit', 'Globalt timetall stopper nye meldinger');
-- Idempotent retry på allerede lagret melding godtas likevel.
select test.ok(public.submit_feedback('28000000-0000-0000-0000-000000000001','f-26','idea','Første',false,'123','ios','Safari') = 'ok', 'Eksisterende melding gir fortsatt ok');
reset role;
rollback;
