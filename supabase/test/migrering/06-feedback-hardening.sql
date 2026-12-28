-- Kjøres rett etter 05-feedback.sql (der databasen er på 1.65.0).
\ir ../../migrations/20261228120000_kryssav_1_66_feedback_hardening.sql
select test.ok((select version from public.schema_version where id) = '1.66.0', 'Oppgraderte fra 1.65.0 til 1.66.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
\ir ../28-feedback-hardening.sql
