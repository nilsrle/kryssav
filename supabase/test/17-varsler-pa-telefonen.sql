-- Varsler på telefonen (Web Push, fra 1.30.0). Familien Lund (f-17) har barnet Ida og de voksne Anna og Bo.
-- Kontoene til Anna, Bo og Ida lagrer telefonene sine. Sjekker hvem som kan lagre, lese og teste, hva som
-- havner i køen når Ida gjør noe, og at bare sendefunksjonen (service_role) kan tømme køen.

create temporary table idag as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on idag to authenticated;

-- Familien Vik (f-6) i 10-varsler-og-grenser.sql har ingen telefoner med varsler. Da havner ingenting i køen.
select test.ok((select count(*) from public.push_outbox) = 0, 'Ingenting i køen uten telefoner med varsler');
select test.ok(public.push_kr(1250) = '1' || chr(160) || '250 kr', 'Beløpet skrives som 1 250 kr');

insert into public.families (id, name) values ('f-17', 'Familien Lund');
insert into public.adults (family_id, id, name, position) values ('f-17', 'anna', 'Anna', 0), ('f-17', 'bo', 'Bo', 1);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days)
  select 'ida', 'f-17', 'Ida', 0, d, 7, 6 from idag;
insert into public.chores (id, family_id, child_id, title, amount_kr, position) values
  ('lund-rydd', 'f-17', 'ida', 'Rydd rommet', 30, 0),
  ('lund-oppvask', 'f-17', 'ida', 'Oppvask', 20, 1),
  ('lund-bil', 'f-17', 'ida', 'Vask bilen', 50, 2);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-17', 'anna@lund.no', 'parent', 'Anna', null),
  ('f-17', 'bo@lund.no', 'parent', 'Bo', null),
  ('f-17', 'ida@lund.no', 'child', 'Ida', 'ida');
insert into auth.users (id, email, email_confirmed_at) values
  ('17171717-0000-0000-0000-000000000001', 'anna@lund.no', now()),
  ('17171717-0000-0000-0000-000000000002', 'bo@lund.no', now()),
  ('17171717-0000-0000-0000-000000000003', 'ida@lund.no', now()),
  ('17171717-0000-0000-0000-000000000009', 'fremmed@lund.no', now());

-- Gyldige nøkler fra en telefon: p256dh er 87 tegn, auth 22.
create temporary table nokler as select 'B' || repeat('a', 86) as p256dh, repeat('Q', 22) as auth;
grant select on nokler to authenticated, service_role;

-- Uten innlogging.
set role anon;
select test.login(null, 'anon');
select test.throws('select count(*) from public.push_subscriptions', 'anon leser telefonene');
select test.throws('select count(*) from public.push_outbox', 'anon leser køen');
select test.throws($$select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/x', 'B' || repeat('a', 86), repeat('Q', 22))$$, 'anon lagrer en telefon');
select test.throws($$select public.forget_push_subscription('https://fcm.googleapis.com/fcm/send/x')$$, 'anon sletter en telefon');
select test.throws('select public.push_test()', 'anon sender testvarsel');
select test.throws('select * from public.push_take(10)', 'anon tømmer køen');
select test.throws($$select public.push_forget(array['https://fcm.googleapis.com/fcm/send/x'])$$, 'anon sletter telefoner');
reset role;
select test.logout();

-- Ida sender et anbud før noen voksen har slått på varsler. Det havner ikke i køen.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000003');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Ida får rolle');
select public.child_action('maintain', '{}'::jsonb);
select public.child_action('propose_mission', jsonb_build_object('title', 'Gjerdet', 'solution', 'Male det.', 'price_kr', 300));
reset role;
select test.logout();
select test.ok((select count(*) from public.push_outbox) = 0, 'Anbudet havner ikke i køen når ingen voksen har varsler');

-- En konto som ikke er med i noen familie, kan ikke lagre en telefon.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000009');
select test.throws_with($$select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/fremmed', (select p256dh from nokler), (select auth from nokler))$$,
  'ikke med i en familie', 'Fremmed lagrer en telefon');
select test.ok(public.push_test() = 0, 'Fremmed har ingen telefoner å teste');
reset role;
select test.logout();

-- Anna slår på varsler. Ukjente tjenester og feil nøkler avvises.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Anna får rolle');
select test.throws_with($$select public.save_push_subscription('http://fcm.googleapis.com/fcm/send/anna', (select p256dh from nokler), (select auth from nokler))$$,
  'KryssAv ikke kjenner', 'En adresse uten https');
select test.throws_with($$select public.save_push_subscription('https://evil.example/fcm.googleapis.com/', (select p256dh from nokler), (select auth from nokler))$$,
  'KryssAv ikke kjenner', 'En ukjent tjeneste');
select test.throws_with($$select public.save_push_subscription('https://fcm.googleapis.com.evil.example/x', (select p256dh from nokler), (select auth from nokler))$$,
  'KryssAv ikke kjenner', 'En tjeneste som later som den er Google');
select test.throws_with($$select public.save_push_subscription('https://fcm.googleapis.com/' || repeat('a', 1000), (select p256dh from nokler), (select auth from nokler))$$,
  'KryssAv ikke kjenner', 'En for lang adresse');
select test.throws_with($$select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/anna', 'kort', (select auth from nokler))$$,
  'ugyldige', 'Feil p256dh');
select test.throws_with($$select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/anna', (select p256dh from nokler), 'a b')$$,
  'ugyldige', 'Feil auth');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/anna', (select p256dh from nokler), (select auth from nokler));
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/anna', (select p256dh from nokler), (select auth from nokler));
select test.ok((select count(*) from public.push_subscriptions) = 1, 'Anna ser telefonen sin, én gang');
select test.ok((select endpoint from public.push_subscriptions) = 'https://fcm.googleapis.com/fcm/send/anna', 'Anna ser adressen');
select test.throws('select p256dh from public.push_subscriptions', 'Anna leser nøklene');
select test.throws('select auth from public.push_subscriptions', 'Anna leser auth');
select test.throws($$insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values ('https://fcm.googleapis.com/fcm/send/ny', '17171717-0000-0000-0000-000000000002', (select p256dh from nokler), (select auth from nokler))$$,
  'Anna skriver rett i tabellen');
select test.throws($$update public.push_subscriptions set endpoint = 'https://fcm.googleapis.com/fcm/send/annen'$$, 'Anna endrer telefonen rett i tabellen');
select test.throws($$delete from public.push_subscriptions$$, 'Anna sletter rett i tabellen');
select test.throws('select count(*) from public.push_outbox', 'Anna leser køen');
select test.throws($$insert into public.push_outbox (family_id, title) values ('f-17', 'Falskt varsel')$$, 'Anna legger et varsel i køen');
select test.throws($$select public.queue_parent_push('f-17', 'Falskt', 'varsel', '')$$, 'Anna kaller queue_parent_push');
select test.throws('select * from public.push_take(10)', 'Anna tømmer køen');
select test.throws($$select public.push_forget(array['https://fcm.googleapis.com/fcm/send/anna'])$$, 'Anna kaller push_forget');
-- Testvarselet går bare til Annas telefoner, høyst ett i minuttet.
select test.ok(public.push_test() = 1, 'Testvarselet går til én telefon');
select test.throws_with('select public.push_test()', 'vent et minutt', 'Et nytt testvarsel med en gang');
reset role;
select test.logout();

-- Bo slår på varsler på to telefoner, og ser bare sine egne.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Bo får rolle');
select public.save_push_subscription('https://web.push.apple.com/bo-iphone', (select p256dh from nokler), (select auth from nokler));
select public.save_push_subscription('https://updates.push.services.mozilla.com/wpush/v2/bo-pc', (select p256dh from nokler), (select auth from nokler));
select test.ok((select count(*) from public.push_subscriptions) = 2, 'Bo ser bare sine to telefoner');
-- Bo kan ikke slette Annas telefon.
select public.forget_push_subscription('https://fcm.googleapis.com/fcm/send/anna');
reset role;
select test.logout();
select test.ok(exists (select 1 from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/anna'),
  'Bo kunne ikke slette Annas telefon');

-- Ida slår også på varsler. Hun får ikke varslene til de voksne.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000003');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/ida', (select p256dh from nokler), (select auth from nokler));
select test.ok((select count(*) from public.push_subscriptions) = 1, 'Ida ser bare sin egen telefon');
select test.throws('select count(*) from public.push_outbox', 'Ida leser køen');
-- Ida sender inn uken, sender et anbud og svarer på to motbud.
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-ida_' || d || '-lund-rydd' from idag), 'checked', true));
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-ida_' || d || '-lund-bil' from idag), 'checked', true));
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'ida_' || d from idag)));
select public.child_action('propose_mission', jsonb_build_object('title', 'Hylla', 'problem', 'Den henger skjevt.', 'solution', 'Skru den fast.', 'price_kr', 1250));
reset role;
select test.logout();
update public.missions set status = 'countered', offer_kr = 250, decided_at = now() where child_id = 'ida' and title = 'Gjerdet';
update public.missions set status = 'countered', offer_kr = 900, decided_at = now() where child_id = 'ida' and title = 'Hylla';
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000003');
select public.child_action('answer_offer', jsonb_build_object('mission_id', (select id from public.missions where title = 'Gjerdet' and child_id = 'ida'), 'accept', true));
select public.child_action('answer_offer', jsonb_build_object('mission_id', (select id from public.missions where title = 'Hylla' and child_id = 'ida'), 'accept', false));
reset role;
select test.logout();

-- Køen: Annas testvarsel og fire varsler til de voksne i familien Lund. Ingen tekst fra en forelder.
select test.ok((select count(*) from public.push_outbox) = 5, 'Fem varsler i køen');
select test.ok((select count(*) from public.push_outbox where user_id = '17171717-0000-0000-0000-000000000001' and title = 'Testvarsel fra KryssAv') = 1,
  'Testvarselet er bare til Anna');
select test.ok((select array_agg(title || ' | ' || body || ' | ' || tab order by id) from public.push_outbox where family_id = 'f-17') = array[
  'Ida har sendt inn 2 oppgaver | 2 oppgaver venter på godkjenning. | godkjenning',
  'Nytt anbud fra Ida | Hylla: 1' || chr(160) || '250 kr. Svar under Godkjenn. | godkjenning',
  'Ida sa ja til motbudet | Gjerdet: 250 kr. | godkjenning',
  'Ida sa nei takk til motbudet | Hylla. Anbudet er trukket. | godkjenning'
], 'Teksten i varslene til de voksne');

-- Et varsel som er eldre enn ett døgn, sendes ikke.
insert into public.push_outbox (family_id, title, body, created_at) values ('f-17', 'Gammelt', '', now() - interval '25 hours');

-- Bare sendefunksjonen (service_role) låner og bekrefter køen. Varslene til familien går til Anna og Bo, ikke til Ida.
set role service_role;
select test.login(null, 'service_role');
create temporary table sendt as select * from public.push_take(100);
select test.ok((select count(*) from sendt) = 1 + 4 * 3, 'Testvarselet til Anna og fire varsler til tre telefoner');
select test.ok((select count(*) from sendt where endpoint = 'https://fcm.googleapis.com/fcm/send/ida') = 0, 'Ida får ikke varslene til de voksne');
select test.ok((select count(*) from sendt where title = 'Gammelt') = 0, 'Et varsel eldre enn ett døgn sendes ikke');
select test.ok((select count(*) from sendt where title = 'Testvarsel fra KryssAv' and endpoint = 'https://fcm.googleapis.com/fcm/send/anna') = 1,
  'Testvarselet går til Annas telefon');
select test.ok((select bool_and(p256dh = (select p256dh from nokler) and auth = (select auth from nokler)) from sendt), 'Sendefunksjonen får nøklene');
select test.ok((select bool_and(family_id = 'f-17') from sendt where title <> 'Testvarsel fra KryssAv'), 'Varselet sier hvilken familie det gjelder');
select test.ok((select count(*) from public.push_take(100)) = 0, 'Lånte varsler deles ikke ut to ganger samtidig');
reset role;
select test.logout();
-- Ubekreftede varsler blir liggende til lånet utløper, og kan hentes på nytt etterpå.
select test.ok((select count(*) from public.push_outbox) = 5, 'Fem lånte varsler venter på push_ack');
update public.push_outbox set locked_until = now() - interval '1 second'
  where id = (select min(id) from sendt);
set role service_role;
select test.login(null, 'service_role');
select test.ok((select count(distinct id) from public.push_take(100)) = 1, 'Et varsel med utløpt lån leveres ut til nytt forsøk');
select test.ok(public.push_ack((select array_agg(distinct id) from sendt)) = 5, 'push_ack sletter alle fem bekreftede varslene');
select test.ok(public.push_forget(array['https://web.push.apple.com/bo-iphone', 'https://ukjent.example/x']) = 1, 'push_forget sletter én telefon');
reset role;
select test.logout();
select test.ok((select count(*) from public.push_outbox) = 0, 'Ingenting igjen i køen etter push_ack');
select test.ok(not exists (select 1 from public.push_subscriptions where endpoint = 'https://web.push.apple.com/bo-iphone'), 'Telefonen som er borte, er slettet');

-- En telefon som logges inn som en annen konto, flyttes dit. Høyst 10 telefoner per konto.
set role authenticated;
select test.login('17171717-0000-0000-0000-000000000002');
select public.save_push_subscription('https://fcm.googleapis.com/fcm/send/anna', (select p256dh from nokler), (select auth from nokler));
select test.ok(exists (select 1 from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/anna'), 'Telefonen er nå Bos');
do $$
begin
  for n in 1 .. 12 loop
    perform public.save_push_subscription('https://fcm.googleapis.com/fcm/send/bo-' || n, (select p256dh from nokler), (select auth from nokler));
  end loop;
end $$;
select test.ok((select count(*) from public.push_subscriptions) = 10, 'Bo har høyst 10 telefoner');
select test.ok(exists (select 1 from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/bo-12'), 'Den nyeste telefonen er med');
select public.forget_push_subscription('https://fcm.googleapis.com/fcm/send/bo-12');
select test.ok(not exists (select 1 from public.push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/bo-12'), 'Bo slår av varsler på en telefon');
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.push_subscriptions where user_id = '17171717-0000-0000-0000-000000000001'), 'Anna har ingen telefoner igjen');

-- En konto som ikke lenger er med i noen familie, mister telefonene sine etter ett døgn.
delete from public.members where user_id = '17171717-0000-0000-0000-000000000003';
update public.push_subscriptions set created_at = now() - interval '2 days' where user_id = '17171717-0000-0000-0000-000000000003';
set role service_role;
select test.login(null, 'service_role');
select count(*) from public.push_take(10);
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.push_subscriptions where user_id = '17171717-0000-0000-0000-000000000003'), 'Telefonen til en konto uten familie er slettet');
select test.ok(exists (select 1 from public.push_subscriptions where user_id = '17171717-0000-0000-0000-000000000002'), 'Bos telefoner er der fortsatt');

-- Tilgangen i tall: ingen RPC for anon, køen bare for service_role, og ingenting i sanntid.
select test.ok(not has_function_privilege('anon', 'public.save_push_subscription(text, text, text)', 'execute'), 'anon kan ikke lagre');
select test.ok(not has_function_privilege('authenticated', 'public.push_take(int)', 'execute'), 'Innloggede kan ikke tømme køen');
select test.ok(not has_function_privilege('authenticated', 'public.push_ack(bigint[])', 'execute'), 'Innloggede kan ikke bekrefte køen');
select test.ok(not has_function_privilege('authenticated', 'public.push_forget(text[])', 'execute'), 'Innloggede kan ikke slette andres telefoner');
select test.ok(not has_function_privilege('authenticated', 'public.queue_parent_push(text, text, text, text)', 'execute'), 'Innloggede kan ikke legge varsler i køen');
select test.ok(has_function_privilege('service_role', 'public.push_take(int)', 'execute'), 'Sendefunksjonen kan tømme køen');
select test.ok(has_function_privilege('service_role', 'public.push_ack(bigint[])', 'execute'), 'Sendefunksjonen kan bekrefte køen');
select test.ok(not has_column_privilege('authenticated', 'public.push_subscriptions', 'p256dh', 'select'), 'Ingen innlogget leser nøklene');
select test.ok(not exists (
  select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename in ('push_subscriptions', 'push_outbox')
), 'Telefonene og køen er ikke med i sanntid');

-- Testene etter denne filen bruker ikke familien Lund.
delete from public.push_subscriptions;
delete from auth.users where id = '17171717-0000-0000-0000-000000000009';
