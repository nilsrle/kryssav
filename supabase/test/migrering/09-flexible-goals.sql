-- Kjøres rett etter 08-one-off-chores.sql (der databasen er på 1.70.0).
\ir ../../migrations/20261230150000_kryssav_1_72_flexible_goals.sql
select test.ok((select version from public.schema_version where id) = '1.72.0', 'Oppgraderte fra 1.70.0 til 1.72.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
select test.ok(not exists(select 1 from public.goals where start_kr <> 0), 'Eksisterende mål fikk start_kr = 0');
\ir ../31-fleksible-sparemal.sql
