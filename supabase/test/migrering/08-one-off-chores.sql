-- Kjøres rett etter 07-rolling-approval.sql (der databasen er på 1.69.0).
\ir ../../migrations/20261230120000_kryssav_1_70_one_off_chores.sql
select test.ok((select version from public.schema_version where id) = '1.70.0', 'Oppgraderte fra 1.69.0 til 1.70.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
\ir ../30-ekstrajobb-denne-uken.sql
