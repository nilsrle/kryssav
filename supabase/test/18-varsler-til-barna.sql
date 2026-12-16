-- Varsler til barna (versjon 2 av varsler på telefonen, fra 1.31.0). Familien Moe (f-18) har de voksne Eva og
-- Per og barna Tuva og Sander. Sjekker at barnet får varsel når en forelder sender tilbake, godkjenner uken og
-- svarer på et anbud, at søsken og de voksne ikke får barnets varsler, at det barnet gjør selv ikke gir barnet
-- et varsel, og at en beskjed eller takk fra en forelder aldri står i varselet.

create temporary table idag18 as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on idag18 to authenticated, service_role;
create temporary table nokler18 as select 'B' || repeat('b', 86) as p256dh, repeat('R', 22) as auth;
grant select on nokler18 to authenticated, service_role;

select test.ok((select count(*) from public.push_outbox) = 0, 'Køen er tom før familien Moe');

insert into public.families (id, name) values ('f-18', 'Familien Moe');
insert into public.adults (family_id, id, name, position) values ('f-18', 'eva', 'Eva', 0), ('f-18', 'per', 'Per', 1);
-- Tuva har uken sin nå. Sanders uker begynner langt frem, så vedlikeholdet ikke lager noen. Den ene uken
-- hans legges inn for hånd lenger ned.
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'tuva', 'f-18', 'Tuva', 0, d, 7, 6, 0, 0, 'eva' from idag18;
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  values ('sander', 'f-18', 'Sander', 1, '2099-01-01', 7, 6, 0, 0, 'eva');
insert into public.chores (id, family_id, child_id, title, amount_kr, position) values
  ('moe-rydd', 'f-18', 'tuva', 'Rydd rommet', 30, 0),
  ('moe-oppvask', 'f-18', 'tuva', 'Oppvask', 20, 1),
  ('moe-bil', 'f-18', 'tuva', 'Vask bilen', 50, 2);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-18', 'eva@moe.no', 'parent', 'Eva', null),
  ('f-18', 'tuva@moe.no', 'child', 'Tuva', 'tuva'),
  ('f-18', 'sander@moe.no', 'child', 'Sander', 'sander');
insert into auth.users (id, email, email_confirmed_at) values
  ('18181818-0000-0000-0000-000000000001', 'eva@moe.no', now()),
  ('18181818-0000-0000-0000-000000000002', 'tuva@moe.no', now()),
  ('18181818-0000-0000-0000-000000000003', 'sander@moe.no', now());

-- Alle tre blir med i familien.
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Eva får rolle');
reset role;
select test.logout();
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000003');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Sander får rolle');
reset role;
select test.logout();
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Tuva får rolle');
select public.child_action('maintain', '{}'::jsonb);
-- Tuva sender et anbud før hun har slått på varsler.
select public.child_action('propose_mission', jsonb_build_object('title', 'Tidlig', 'solution', 'Gjøre det tidlig.', 'price_kr', 40));
reset role;
select test.logout();

-- Eva sier nei. Tuva har ikke slått på varsler, så ingenting havner i køen.
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000001');
update public.missions set status = 'rejected', parent_note = 'Ikke nå', decided_at = now() where child_id = 'tuva' and title = 'Tidlig';
reset role;
select test.logout();
select test.ok((select count(*) from public.push_outbox) = 0, 'Et svar til et barn uten varsler havner ikke i køen');

-- Eva slår på varsler på én telefon, Tuva på to og Sander på én.
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000001');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/eva', (select p256dh from nokler18), (select auth from nokler18));
reset role;
select test.logout();
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000003');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/sander', (select p256dh from nokler18), (select auth from nokler18));
select public.child_action('propose_mission', jsonb_build_object('title', 'Snømåking', 'solution', 'Måke hele innkjørselen.', 'price_kr', 50));
reset role;
select test.logout();
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000002');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/tuva-1', (select p256dh from nokler18), (select auth from nokler18));
select public.save_push_subscription('https://web.push.apple.com/tuva-2', (select p256dh from nokler18), (select auth from nokler18));
-- Tuva huker av tre oppgaver, sender inn uken og sender fire anbud.
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-tuva_' || d || '-moe-rydd' from idag18), 'checked', true));
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-tuva_' || d || '-moe-oppvask' from idag18), 'checked', true));
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-tuva_' || d || '-moe-bil' from idag18), 'checked', true));
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'tuva_' || d from idag18)));
select public.child_action('propose_mission', jsonb_build_object('title', 'Male boden', 'solution', 'To strøk.', 'price_kr', 300));
select public.child_action('propose_mission', jsonb_build_object('title', 'Hylla på badet', 'solution', 'Skru den fast.', 'price_kr', 100));
select public.child_action('propose_mission', jsonb_build_object('title', 'Bilen inni', 'solution', 'Vaske den inni.', 'price_kr', 80));
select public.child_action('propose_mission', jsonb_build_object('title', 'Olje sykkelen', 'solution', 'Olje kjedet.', 'price_kr', 60));
-- Et barn kan ikke legge et varsel i køen.
select test.throws($$select public.queue_child_push('tuva', 'Falskt', 'varsel', '')$$, 'Tuva kaller queue_child_push');
select test.throws($$select public.queue_child_push('sander', 'Falskt', 'varsel', '')$$, 'Tuva legger et varsel til Sander i køen');
reset role;
select test.logout();

-- Eva sender to oppgaver tilbake, godkjenner den tredje med en takk og svarer på anbudene.
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000001');
select public.send_back((select 'tuva_' || d from idag18),
  (select array['i-tuva_' || d || '-moe-oppvask', 'i-tuva_' || d || '-moe-bil'] from idag18), 'Husk såpe og svamp');
select public.approve_week(
  (select jsonb_build_object('id', 'pay-tuva_' || d || '-a1', 'period_id', 'tuva_' || d, 'amount_kr', 30, 'bonus_kr', 0,
    'chore_kr', 30, 'payer', 'eva', 'detail', jsonb_build_array(jsonb_build_object('title', 'Rydd rommet', 'amountKr', 30)),
    'thanks', 'Takk, Tuva!') from idag18),
  (select array['i-tuva_' || d || '-moe-rydd'] from idag18));
update public.missions set status = 'accepted', decided_at = now() where child_id = 'tuva' and title = 'Male boden';
update public.missions set status = 'countered', offer_kr = 80, parent_note = 'Bare den nederste', decided_at = now()
  where child_id = 'tuva' and title = 'Hylla på badet';
update public.missions set status = 'rejected', parent_note = 'Ikke i vinter', decided_at = now() where child_id = 'tuva' and title = 'Bilen inni';
update public.missions set status = 'accepted', decided_at = now() where child_id = 'sander' and title = 'Snømåking';
-- Eva avlyser oppdraget hun sa ja til.
update public.missions set status = 'rejected' where child_id = 'tuva' and title = 'Male boden';
-- En forelder kan heller ikke legge et varsel i køen.
select test.throws($$select public.queue_child_push('tuva', 'Falskt', 'varsel', '')$$, 'Eva kaller queue_child_push');
reset role;
select test.logout();

-- Tuva sier nei takk til motbudet og trekker et anbud. Svaret gir de voksne et varsel, men ikke Tuva.
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000002');
select public.child_action('answer_offer', jsonb_build_object('mission_id', (select id from public.missions where title = 'Hylla på badet' and child_id = 'tuva'), 'accept', false));
select public.child_action('withdraw_mission', jsonb_build_object('mission_id', (select id from public.missions where title = 'Olje sykkelen' and child_id = 'tuva')));
reset role;
select test.logout();

-- Sanders uke er over. Eva sender en oppgave tilbake, og den gir ingen penger.
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, menu_created, closed)
  values ('sander_2026-01-05', 'f-18', 'sander', '2026-01-05', '2026-01-11', 0, true, true);
insert into public.chore_instances (id, period_id, child_id, chore_id, origin_period_id, title, amount_kr, status, checked, submitted_on)
  values
    ('i-sander_2026-01-05-s-hund', 'sander_2026-01-05', 'sander', 's-hund', 'sander_2026-01-05', 'Gå tur med hunden', 30, 'pending', true, '2026-01-11'),
    ('i-sander_2026-01-05-s-rydd', 'sander_2026-01-05', 'sander', 's-rydd', 'sander_2026-01-05', 'Rydd rommet', 40, 'pending', true, '2026-01-11');
set role authenticated;
select test.login('18181818-0000-0000-0000-000000000001');
select test.ok((public.send_back('sander_2026-01-05', array['i-sander_2026-01-05-s-hund'], 'Den ble ikke gjort') ->> 'missed')::boolean,
  'Sanders uke er over');
reset role;
select test.logout();

-- Køen. Barnas varsler har faste tekster, uten beskjeden eller takken fra Eva.
select test.ok((select array_agg(title || ' | ' || body || ' | ' || tab order by id) from public.push_outbox where child_id = 'tuva') = array[
  'Se på oppgavene igjen | Gjelder: Oppvask, Vask bilen. Les beskjeden i appen, rett det og send inn på nytt. | oppgaver',
  'Uken er godkjent | Så fint! Du fikk 30 kr. Åpne appen, du har fått en hilsen. | oppgaver',
  'Du fikk ja til den ekstra oppgaven | Male boden: 300 kr. Den kommer i listen din neste uke. | oppdrag',
  'Ny pris på den ekstra oppgaven din | Hylla på badet: 80 kr i stedet for 100 kr. Svar under Ekstra. | oppdrag',
  'Du fikk nei til den ekstra oppgaven | Bilen inni. Les hvorfor under Ekstra. | oppdrag',
  'Den ekstra oppgaven er avlyst | Male boden. | oppdrag'
], 'Teksten i varslene til Tuva');
select test.ok((select array_agg(title || ' | ' || body || ' | ' || tab order by id) from public.push_outbox where child_id = 'sander') = array[
  'Du fikk ja til den ekstra oppgaven | Snømåking: 50 kr. Den kommer i listen din neste uke. | oppdrag',
  'Oppgaven ble ikke godkjent | Gjelder: Gå tur med hunden. Uken er over, så det gir ingen penger. | oppgaver'
], 'Teksten i varslene til Sander');
select test.ok(not exists (
  select 1 from public.push_outbox
  where (title || ' ' || body) ~ '(Husk såpe|Takk, Tuva|Bare den nederste|Ikke i vinter|Den ble ikke gjort|Ikke nå)'
), 'Ingen beskjed eller takk fra en forelder i køen');
-- De voksne får innsendingen, fem anbud og Tuvas svar på motbudet. Anbudet «Tidlig» kom før Eva hadde varsler.
select test.ok((select count(*) from public.push_outbox where family_id = 'f-18') = 7, 'Sju varsler til de voksne');
select test.ok((select count(*) from public.push_outbox where family_id = 'f-18' and title = 'Tuva sa nei takk til motbudet') = 1,
  'Tuvas svar går til de voksne');
-- Et varsel har nøyaktig én mottaker.
select test.throws($$insert into public.push_outbox (family_id, child_id, title) values ('f-18', 'tuva', 'To mottakere')$$,
  'Et varsel med både familie og barn');
select test.throws($$insert into public.push_outbox (title) values ('Ingen mottaker')$$, 'Et varsel uten mottaker');

-- Tilgangen: bare databasen legger varsler i kø.
select test.ok(not has_function_privilege('authenticated', 'public.queue_child_push(text, text, text, text)', 'execute'),
  'Innloggede kan ikke kalle queue_child_push');
select test.ok(not has_function_privilege('anon', 'public.queue_child_push(text, text, text, text)', 'execute'),
  'anon kan ikke kalle queue_child_push');
select test.ok(not has_function_privilege('authenticated', 'public.queue_mission_push()', 'execute'),
  'Innloggede kan ikke kalle queue_mission_push');

-- Sendefunksjonen: Tuvas varsler går til begge telefonene hennes, Sanders bare til hans, og de voksnes bare til Eva.
set role service_role;
select test.login(null, 'service_role');
create temporary table sendt18 as select * from public.push_take(100);
select test.ok((select count(*) from sendt18) = 6 * 2 + 2 + 7, 'Seks varsler til to telefoner, to til én og sju til Eva');
select test.ok((select count(*) from sendt18 where endpoint in ('https://fcm.googleapis.com/fcm/send/tuva-1', 'https://web.push.apple.com/tuva-2')) = 12,
  'Tuva får sine seks varsler på begge telefonene');
select test.ok(not exists (
  select 1 from sendt18 where endpoint like '%tuva%' and (title like 'Nytt anbud%' or title like '%sendt inn%' or title like '%motbudet' or body like 'Snømåking%' or body like '%hunden%')
), 'Tuva får ikke varslene til de voksne eller Sander');
select test.ok((select array_agg(distinct endpoint) from sendt18 where tab <> 'godkjenning' and (body like 'Snømåking%' or body like '%hunden%')) = array['https://fcm.googleapis.com/fcm/send/sander'],
  'Sanders varsler går bare til Sander');
select test.ok((select array_agg(distinct endpoint) from sendt18 where title like 'Nytt anbud%' or title like '%sendt inn%' or title like '%motbudet') = array['https://fcm.googleapis.com/fcm/send/eva'],
  'De voksnes varsler går bare til Eva');
select test.ok(not exists (select 1 from sendt18 where endpoint = 'https://fcm.googleapis.com/fcm/send/eva' and tab in ('oppgaver', 'oppdrag')),
  'Eva får ikke barnas varsler');
select test.ok((select bool_and(family_id = 'f-18') from sendt18), 'Alle varslene sier at de gjelder familien Moe');
select test.ok((select count(*) from public.push_take(100)) = 0, 'Køen er tom etterpå');
select test.ok(public.push_ack((select array_agg(distinct id) from sendt18)) = 15, 'Alle femten varslene bekreftes');
reset role;
select test.logout();

-- Testene etter denne filen bruker ikke familien Moe.
delete from public.push_subscriptions;
