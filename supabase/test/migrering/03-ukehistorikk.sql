-- Bare i lokal testdatabase. Gjenskap forskjellen mellom 1.55 og 1.59 på
-- en database med familier og betalinger. Ingen av endringene beholdes.
begin;
create temp table original as select * from public.chore_instances;
create temp table betaling as select * from public.payouts;
drop view public.week_tasks;
update public.schema_version set version = '1.55.0' where id;
\ir ../../migrations/20261216180436_kryssav_1_59_week_tasks.sql
select test.ok((select version from public.schema_version where id) = '1.59.0', 'Migreringen setter versjon');
select test.ok((select sum(jsonb_array_length(tasks)) from public.week_tasks) =
  (select count(*) from original), 'Alle oppgaver er med etter oppgradering');
select test.ok(not exists ((table original except table public.chore_instances)
  union all (table public.chore_instances except table original)), 'Oppgaver er uendret');
select test.ok(not exists ((table betaling except table public.payouts)
  union all (table public.payouts except table betaling)), 'Utbetalinger er uendret');
select test.ok((select 'security_invoker=true' = any(reloptions) from pg_class
  where oid = 'public.week_tasks'::regclass), 'Tilgangen følger brukeren etter oppgradering');
select test.ok(has_table_privilege('authenticated','public.week_tasks','select')
  and not has_table_privilege('anon','public.week_tasks','select'), 'Bare innloggede leser ukevisningen');
rollback;
