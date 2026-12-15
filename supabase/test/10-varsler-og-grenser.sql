-- Ingen varsler fra databasen (fra 1.29.0) og grenser mot misbruk. Familien Vik (f-6)
-- har barnet Lea og de voksne Mor, Far og Bestefar. I testene lagrer net.http_post det som ville blitt
-- sendt, i test.ntfy (supabase/test/supabase.sql). Fra 1.29.0 skal ingenting havne der. Lea har sin egen
-- uke som starter i dag.

create temporary table idag as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on idag to authenticated;
delete from test.ntfy;

-- Funksjonene som sendte varsler, finnes ikke lenger.
select test.ok(to_regprocedure('public.send_ntfy(text[], text, text, text)') is null, 'send_ntfy er fjernet');
select test.ok(to_regprocedure('public.notify_adults(text, text, text, text)') is null, 'notify_adults er fjernet');
select test.ok(to_regprocedure('public.notify_parent_removed()') is null, 'notify_parent_removed er fjernet');
select test.ok(to_regprocedure('public.format_kr(int)') is null and to_regprocedure('public.format_range(date, date)') is null,
  'format_kr og format_range er fjernet');
select test.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'schema_version' and column_name = 'notify'),
  'schema_version har ikke notify lenger');

insert into public.families (id, name) values ('f-6', 'Familien Vik');
insert into public.adults (family_id, id, name, position) values
  ('f-6', 'mor', 'Mor', 0),
  ('f-6', 'far', 'Far', 1),
  ('f-6', 'bestefar', 'Bestefar', 2);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days)
  select 'lea', 'f-6', 'Lea', 0, d, 7, 6 from idag;
insert into public.chores (id, family_id, child_id, title, amount_kr, position) values
  ('vik-klaer-a', 'f-6', 'lea', 'Brett klær', 40, 0),
  ('vik-klaer-b', 'f-6', 'lea', 'Brett klær', 1250, 1),
  ('vik-bil', 'f-6', 'lea', 'Vask bilen', 50, 2);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-6', 'far@vik.no', 'parent', 'Far', null),
  ('f-6', 'lea@vik.no', 'child', 'Lea', 'lea');
insert into auth.users (id, email, email_confirmed_at) values
  ('bbbbbbbb-0000-0000-0000-000000000006', 'lea@vik.no', now()),
  ('bbbbbbbb-0000-0000-0000-000000000016', 'far@vik.no', now());

-- Lea sender inn uken, sender anbud og svarer på motbud. Alt lagres, og ingenting sendes.
set role authenticated;
select test.login('bbbbbbbb-0000-0000-0000-000000000006');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Lea får rolle');
select public.child_action('maintain', '{}'::jsonb);
select test.ok((select count(*) from public.adults) = 0, 'Lea ser ikke de voksne');
select test.throws_with($$select public.child_action('submit_week', jsonb_build_object('period_id', (select 'lea_' || d from idag)))$$,
  'huk av', 'Lea sender inn uten å ha huket av');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-lea_' || d || '-vik-klaer-b' from idag), 'checked', true));
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-lea_' || d || '-vik-bil' from idag), 'checked', true));
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'lea_' || d from idag)));
select public.child_action('propose_mission', jsonb_build_object(
  'title', 'Hylla', 'problem', 'Hylla henger skjevt.', 'solution', 'Skru den fast.', 'price_kr', 80));
-- Fra 1.25.0 sender appen ikke «Hva er galt?». En eldre app sender det fortsatt, som Hylla over.
select public.child_action('propose_mission', jsonb_build_object(
  'title', 'Gjerdet', 'solution', 'Male det.', 'price_kr', 300));
reset role;
select test.logout();
select test.ok((select count(*) from public.chore_instances where child_id = 'lea' and status = 'pending') = 2, 'Uken er sendt inn');
select test.ok((select problem from public.missions where child_id = 'lea' and title = 'Gjerdet') = '', 'Et anbud uten problem lagres med tom tekst');

update public.missions set status = 'countered', offer_kr = 60, decided_at = now() where child_id = 'lea' and title = 'Hylla';
update public.missions set status = 'countered', offer_kr = 200, decided_at = now() where child_id = 'lea' and title = 'Gjerdet';
set role authenticated;
select test.login('bbbbbbbb-0000-0000-0000-000000000006');
select public.child_action('answer_offer', jsonb_build_object(
  'mission_id', (select id from public.missions where title = 'Hylla'), 'accept', true));
select public.child_action('answer_offer', jsonb_build_object(
  'mission_id', (select id from public.missions where title = 'Gjerdet'), 'accept', false));
select public.child_action('propose_mission', jsonb_build_object(
  'title', 'Sykkelen', 'problem', 'Kjedet hopper av.', 'solution', 'Stramme kjedet.', 'price_kr', 40));
reset role;
select test.logout();
select test.ok((select status from public.missions where title = 'Hylla') = 'accepted', 'Ja til motbudet er lagret');
select test.ok((select status from public.missions where title = 'Gjerdet') = 'withdrawn', 'Nei takk er lagret');
select test.ok((select count(*) from test.ntfy) = 0, 'Databasen sender ingen varsler (1.29.0)');

-- Grenser per døgn: 20 anbud og 20 sparemål. Lea trekker hvert anbud, så hun har under 5 som venter.
set role authenticated;
select test.login('bbbbbbbb-0000-0000-0000-000000000006');
select public.child_action('withdraw_mission', jsonb_build_object('mission_id', (select id from public.missions where title = 'Sykkelen')));
do $$
declare
  n int;
  made int := (select count(*) from public.missions where child_id = 'lea');
begin
  for n in made + 1 .. 20 loop
    perform public.child_action('propose_mission', jsonb_build_object(
      'title', 'Anbud ' || n, 'problem', 'p', 'solution', 's', 'price_kr', 10));
    perform public.child_action('withdraw_mission', jsonb_build_object(
      'mission_id', (select id from public.missions where child_id = 'lea' and title = 'Anbud ' || n)));
  end loop;
  for n in 1 .. 20 loop
    perform public.child_action('set_goal', jsonb_build_object('title', 'Mål ' || n, 'target_kr', 100));
    perform public.child_action('end_goal', '{}'::jsonb);
  end loop;
end $$;
select test.throws_with($$select public.child_action('propose_mission', jsonb_build_object(
  'title', 'Ett til', 'problem', 'p', 'solution', 's', 'price_kr', 10))$$,
  'det siste døgnet', 'Anbud nummer 21 samme døgn');
select test.throws_with($$select public.child_action('set_goal', jsonb_build_object('title', 'Ett til', 'target_kr', 100))$$,
  'det siste døgnet', 'Sparemål nummer 21 samme døgn');
reset role;
select test.logout();

-- Forelderen ser de voksne. Store rader og for mange rader avvises.
set role authenticated;
select test.login('bbbbbbbb-0000-0000-0000-000000000016');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Far får rolle');
select test.ok((select array_agg(name order by position) from public.adults) = array['Mor', 'Far', 'Bestefar'], 'Far ser de voksne');
select test.throws_with($$insert into public.chores (id, family_id, child_id, title, amount_kr) values ('vik-lang', 'f-6', 'lea', repeat('a', 201), 10)$$,
  'chores_size_check', 'En oppgave med for langt navn');
select test.throws_with($$insert into public.chores (id, family_id, child_id, title, amount_kr, instructions) values ('vik-lang', 'f-6', 'lea', 'Lang', 10, repeat('a', 10001))$$,
  'chores_size_check', 'En oppgave med for lang forklaring');
select test.throws_with($$insert into public.chores (id, family_id, child_id, title, amount_kr, instruction_image) values ('vik-lang', 'f-6', 'lea', 'Bilde', 10, repeat('a', 400001))$$,
  'chores_size_check', 'En oppgave med for stort bilde');
select test.throws_with($$insert into public.chores (id, family_id, child_id, title, amount_kr, done_criteria)
  select 'vik-lang', 'f-6', 'lea', 'Punkter', 10, jsonb_agg('punkt ' || n) from generate_series(1, 31) n$$,
  'chores_size_check', 'En oppgave med 31 punkter');
select test.throws_with($$update public.chore_instances set review_note = repeat('a', 2001) where child_id = 'lea'$$,
  'chore_instances_size_check', 'En beskjed som er for lang');
select test.throws_with($$update public.periods set feedback = repeat('a', 2001) where child_id = 'lea'$$,
  'periods_size_check', 'En tilbakemelding som er for lang');
select test.throws_with($$update public.children set name = repeat('a', 61) where id = 'lea'$$,
  'children_size_check', 'Et barn med for langt navn');
-- DATA-05: oppholdet må være kortere enn syklusen, ellers kan to uker være åpne samtidig.
select test.throws_with($$update public.children set stay_days = cycle_days where id = 'lea'$$,
  'children_stay_check', 'Et barn som er hos dere hele syklusen');
select test.throws_with($$update public.children set cycle_days = 2, stay_days = 5 where id = 'lea'$$,
  'children_stay_check', 'Et opphold som er lengre enn syklusen');
select test.throws_with($$insert into public.duties (id, family_id, title) values ('vik-lang', 'f-6', repeat('a', 201))$$,
  'duties_size_check', 'En plikt med for langt navn');
select test.throws_with($$insert into public.allowed_emails (family_id, email, role, display_name) values ('f-6', 'lang@vik.no', 'parent', repeat('a', 81))$$,
  'allowed_emails_size_check', 'En konto med for langt navn');
insert into public.chores (id, family_id, child_id, title, amount_kr, instructions)
  values ('vik-lang', 'f-6', 'lea', repeat('a', 200), 10, repeat('a', 10000));
select test.ok(exists (select 1 from public.chores where id = 'vik-lang'), 'En oppgave akkurat innenfor grensen lagres');
delete from public.chores where id = 'vik-lang';

-- Antall per familie.
insert into public.duties (id, family_id, title) select 'vik-plikt-' || n, 'f-6', 'Plikt ' || n from generate_series(1, 50) n;
select test.throws_with($$insert into public.duties (id, family_id, title) values ('vik-plikt-51', 'f-6', 'En til')$$,
  'høyst 50 hverdagsplikter', 'Plikt nummer 51');
insert into public.duties (id, family_id, title) values ('vik-plikt-1', 'f-6', 'Ny tittel')
  on conflict (id) do update set title = excluded.title;
select test.ok((select title from public.duties where id = 'vik-plikt-1') = 'Ny tittel', 'En plikt som finnes, kan lagres når grensen er nådd');
select test.throws_with($$insert into public.duties (id, family_id, title) select 'vik-ny-' || n, 'f-6', 'Ny' from generate_series(1, 2) n$$,
  'høyst 50 hverdagsplikter', 'Flere nye plikter i én lagring');
delete from public.duties where family_id = 'f-6';

insert into public.chores (id, family_id, child_id, title, amount_kr)
  select 'vik-oppgave-' || n, 'f-6', 'lea', 'Oppgave ' || n, 10 from generate_series(4, 200) n;
select test.throws_with($$insert into public.chores (id, family_id, child_id, title, amount_kr) values ('vik-oppgave-201', 'f-6', 'lea', 'En til', 10)$$,
  'høyst 200 oppgaver', 'Oppgave nummer 201');
delete from public.chores where id like 'vik-oppgave-%';

select test.throws($$insert into public.adults (family_id, id, name, position) select 'f-6', 'voksen-' || n, 'Voksen ' || n, n from generate_series(4, 6) n$$, 'En forelder kan ikke legge til nye betalere uten konto');
-- Eldre rader fra før kravet om konto.
reset role;
insert into public.adults (family_id, id, name, position) select 'f-6', 'voksen-' || n, 'Voksen ' || n, n from generate_series(4, 6) n;
set role authenticated;
select test.throws_with($$insert into public.adults (family_id, id, name, position) values ('f-6', 'voksen-7', 'Voksen 7', 7)$$,
  'høyst 6 voksne', 'Voksen nummer 7');
delete from public.adults where family_id = 'f-6' and id like 'voksen-%';

insert into public.allowed_emails (family_id, email, role, display_name)
  select 'f-6', 'konto' || n || '@vik.no', 'parent', 'Konto ' || n from generate_series(3, 30) n;
select test.throws_with($$insert into public.allowed_emails (family_id, email, role) values ('f-6', 'konto31@vik.no', 'parent')$$,
  'høyst 30 kontoer', 'Konto nummer 31');
delete from public.allowed_emails where family_id = 'f-6' and email like 'konto%';

insert into public.children (id, family_id, name, position, anchor_date)
  select 'vik-barn-' || n, 'f-6', 'Barn ' || n, n, '2099-01-01' from generate_series(2, 12) n;
select test.throws_with($$insert into public.children (id, family_id, name, position) values ('vik-barn-13', 'f-6', 'Barn 13', 13)$$,
  'høyst 12 barn', 'Barn nummer 13');
reset role;
select test.logout();
delete from public.children where id like 'vik-barn-%';

-- Grensene gjelder én familie. Familien Mamma og Nils kan fortsatt legge til.
set role authenticated;
select test.login('11111111-1111-1111-1111-111111111111');
insert into public.duties (id, family_id, title) values ('f1-ekstra', 'f-1', 'Ekstra');
select test.ok(exists (select 1 from public.duties where id = 'f1-ekstra'), 'En annen familie er ikke berørt');
delete from public.duties where id = 'f1-ekstra';
reset role;
select test.logout();
