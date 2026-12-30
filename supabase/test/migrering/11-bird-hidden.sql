-- Kjøres rett etter 10-give-bonus.sql (der databasen er på 1.73.0).
\ir ../../migrations/20261230170000_kryssav_1_76_bird_hidden.sql
select test.ok((select version from public.schema_version where id) = '1.76.0', 'Oppgraderte fra 1.73.0 til 1.76.0');
select test.ok(exists(select 1 from public.families where id = 'f-1'), 'Beholdt familien');
select test.ok(not exists(select 1 from public.children where bird_hidden), 'Eksisterende barn fikk bird_hidden = false');
\ir ../33-enkel-visning.sql
