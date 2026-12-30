-- Kjøres rett etter 06-feedback-hardening.sql (der databasen er på 1.66.0).
\ir ../../migrations/20261230100000_kryssav_1_69_rolling_approval.sql
select test.ok((select version from public.schema_version where id) = '1.69.0', 'Oppgraderte fra 1.66.0 til 1.69.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
\ir ../29-lopende-godkjenning.sql
