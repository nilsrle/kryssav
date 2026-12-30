-- Kjøres rett etter 09-flexible-goals.sql (der databasen er på 1.72.0).
\ir ../../migrations/20261230160000_kryssav_1_73_give_bonus.sql
select test.ok((select version from public.schema_version where id) = '1.73.0', 'Oppgraderte fra 1.72.0 til 1.73.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
\ir ../32-spontan-bonus.sql
