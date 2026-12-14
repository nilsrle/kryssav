-- En forelder legger til et barn slik appen gjør (RLS-01, fra 1.33.1).
-- saveCloud lagrer et nytt barn med upsert: on_conflict=id og select=id. Postgres sjekker da den nye raden
-- mot regelen for å lese children. Fra 1.20.0 til 1.33.0 slo regelen opp raden i children med
-- visible_children, som ikke ser en rad fra samme setning, og lagringen ble avvist med
-- «new row violates row-level security policy for table "children"». Testene før la til barn uten returning.
-- Nils er forelder i f-1, Fugl er barn, og Fremmed er ikke med i f-1. De kommer fra 01-tilgang.sql.

create temporary table dag21 as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag21 to authenticated;

set role authenticated;
select test.login('11111111-1111-1111-1111-111111111111');

-- Som appen: upsert med on conflict og returning.
with ny as (
  insert into public.children (id, name, position, anchor_date, cycle_days, stay_days, family_id)
    select 'lise-21', 'Lise', 7, d, 14, 6, 'f-1' from dag21
  on conflict (id) do update set name = excluded.name
  returning id
)
select test.ok((select count(*) from ny) = 1, 'En forelder lagrer et nytt barn med on conflict og returning');

-- Et vanlig insert med returning.
with ny as (
  insert into public.children (id, name, position, anchor_date, cycle_days, stay_days, family_id)
    select 'per-21', 'Per', 8, d, 7, 6, 'f-1' from dag21
  returning id
)
select test.ok((select count(*) from ny) = 1, 'En forelder lagrer et nytt barn med returning');

-- Samme upsert en gang til endrer barnet som finnes.
with endret as (
  insert into public.children (id, name, position, anchor_date, cycle_days, stay_days, family_id)
    select 'lise-21', 'Lise Marie', 7, d, 14, 6, 'f-1' from dag21
  on conflict (id) do update set name = excluded.name
  returning name
)
select test.ok((select name from endret) = 'Lise Marie', 'Upsert av et barn som finnes, endrer navnet');

select test.ok(
  (select count(*) from public.children where id in ('lise-21', 'per-21')) = 2,
  'Forelderen ser de nye barna'
);

select test.ok(
  (select count(*) from public.children where id in ('lise-21', 'per-21') and bonus_amount = 0 and bonus_chores = 0) = 2,
  'Nye barn i en eksisterende familie har bonus avslått');

-- Et barn ser bare seg selv, også etter rettingen.
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok((select count(*) from public.children where id in ('lise-21', 'per-21')) = 0, 'Fugl ser ikke de nye søsknene');
select test.ok((select count(*) from public.children where id = 'fugl') = 1, 'Fugl ser seg selv');
select test.throws(
  $$insert into public.children (id, name, position, anchor_date, cycle_days, stay_days, family_id)
    values ('barn-lager-21', 'X', 9, current_date, 7, 6, 'f-1') returning id$$,
  'Et barn kan ikke legge til et barn'
);

-- En som ikke er forelder i f-1, kan verken legge til eller se barna der.
select test.login('33333333-3333-3333-3333-333333333333');
select test.throws(
  $$insert into public.children (id, name, position, anchor_date, cycle_days, stay_days, family_id)
    values ('fremmed-21', 'X', 9, current_date, 7, 6, 'f-1')
    on conflict (id) do update set name = excluded.name returning id$$,
  'En som ikke er forelder i familien, kan ikke legge til et barn'
);
select test.ok((select count(*) from public.children where family_id = 'f-1') = 0, 'Fremmed ser ingen barn i f-1');

-- Rydd opp, så testene etter ser familien som før.
select test.login('11111111-1111-1111-1111-111111111111');
delete from public.children where id in ('lise-21', 'per-21');
select test.ok((select count(*) from public.children where id in ('lise-21', 'per-21')) = 0, 'De nye barna er slettet igjen');

reset role;
select test.logout();
