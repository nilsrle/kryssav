-- Paringstall (1.22.0). Telefonen til Mia logger inn uten e-post og får et tall med seks sifre. Kari skriver
-- tallet under Mer og velger Mia. Telefonen viser familien og barnet, og blir med først når noen trykker
-- «Ja» på den. En fremmed forelder som gjetter et tall, får ikke telefonen med i sin familie uten «Ja».

create temporary table tall (navn text primary key, verdi text);
grant select, insert, update on tall to authenticated;
delete from test.ntfy;

insert into auth.users (id, email, email_confirmed_at) values
  ('12121212-0000-0000-0000-000000000001', 'kari@tall.no', now()),
  ('12121212-0000-0000-0000-000000000002', 'fremmed@annen.no', now()),
  ('12121212-0000-0000-0000-000000000003', null, null),
  ('12121212-0000-0000-0000-000000000004', null, null),
  ('12121212-0000-0000-0000-000000000005', 'barn@tall.no', now()),
  ('12121212-0000-0000-0000-000000000006', 'ubekreftet@tall.no', null);

-- Uten innlogging kan ingenting av dette brukes.
set role anon;
select test.login(null, 'anon');
select test.throws($$select public.start_pairing()$$, 'anon får et tall');
select test.throws($$select public.pairing_status()$$, 'anon spør etter tallet');
select test.throws($$select public.offer_pairing('f-1', '123456', 'fugl')$$, 'anon skriver inn et tall');
select test.throws($$select public.confirm_pairing(true)$$, 'anon sier ja');
select test.throws('select count(*) from public.pairings', 'anon leser tallene');
reset role;
select test.logout();

-- Kari og den fremmede har hver sin familie.
update public.app_settings set open_families = true;
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000001');
insert into tall values ('familie', public.create_family('Familien Tall', 'Kari', 'Mia'));
insert into tall select 'mia', id from public.children where family_id = (select verdi from tall where navn = 'familie');
select test.login('12121212-0000-0000-0000-000000000002');
insert into tall values ('fremmed', public.create_family('Familien Fremmed', 'Fremmed', 'Ola'));
insert into tall select 'ola', id from public.children where family_id = (select verdi from tall where navn = 'fremmed');
reset role;
select test.logout();

-- En konto med bekreftet e-post bruker invitasjonen. En ubekreftet e-post er som ingen e-post.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000005');
select test.throws_with($$select public.start_pairing()$$, 'invitasjonen', 'En konto med e-post får et tall');
select test.login('12121212-0000-0000-0000-000000000006');
select test.ok(public.start_pairing() ->> 'number' ~ '^[0-9]{6}$', 'En ubekreftet e-post får et tall');
select test.throws('select * from public.pairings', 'En innlogget leser tallene');
select test.throws('insert into public.pairings (user_id, number_hash, expires_at) values (auth.uid(), ''x'', now())', 'En innlogget lager et tall selv');
reset role;
select test.logout();

-- Telefonen til Mia får et tall. Et nytt tall erstatter det forrige.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000003');
select test.ok(public.pairing_status() ->> 'status' = 'none', 'Telefonen har ikke noe tall ennå');
insert into tall select 'første', public.start_pairing() ->> 'number';
insert into tall select 'tallet', public.start_pairing() ->> 'number';
select test.ok((select verdi from tall where navn = 'tallet') ~ '^[0-9]{6}$', 'Tallet har seks sifre');
select test.ok(public.pairing_status() ->> 'status' = 'waiting', 'Telefonen venter på en voksen');
select test.ok((public.pairing_status() ->> 'expires_at')::timestamptz between now() + interval '9 minutes' and now() + interval '11 minutes',
  'Tallet gjelder i 10 minutter');
select test.ok(not (public.confirm_pairing(true) ->> 'ok')::boolean, 'Telefonen kan ikke si ja før en voksen har skrevet tallet');
select test.ok(public.pairing_status() ->> 'status' = 'waiting', 'Et ja for tidlig sletter ikke tallet');
select test.ok(count(*) = 0, 'Telefonen ser ingen barn før den er med') from public.children;
reset role;
select test.logout();
select test.ok((select count(*) from public.pairings where user_id = '12121212-0000-0000-0000-000000000003') = 1, 'Én rad per telefon');
select test.ok((select number_hash from public.pairings where user_id = '12121212-0000-0000-0000-000000000003')
  = public.code_hash((select verdi from tall where navn = 'tallet')), 'Bare hashen av tallet er lagret');
select test.ok(not exists (select 1 from public.pairings where number_hash = public.code_hash((select verdi from tall where navn = 'første')))
  or (select verdi from tall where navn = 'første') = (select verdi from tall where navn = 'tallet'), 'Det første tallet gjelder ikke lenger');

-- Bare en forelder i familien kan skrive inn tallet, og bare for et barn i sin egen familie.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
select test.throws_with($$select public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'tallet'), (select verdi from tall where navn = 'mia'))$$,
  'bare en forelder', 'En telefon som ikke er med, skriver inn tallet');
select test.login('12121212-0000-0000-0000-000000000001');
select test.throws_with($$select public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'tallet'), (select verdi from tall where navn = 'ola'))$$,
  'velg barnet', 'Kari velger et barn i en annen familie');
select test.throws_with($$select public.offer_pairing((select verdi from tall where navn = 'fremmed'), (select verdi from tall where navn = 'tallet'), (select verdi from tall where navn = 'ola'))$$,
  'bare en forelder', 'Kari skriver inn tallet for en annen familie');

-- Et feil tall blir lagret som et feil forsøk.
select test.ok(not (public.offer_pairing((select verdi from tall where navn = 'familie'), 'abc', (select verdi from tall where navn = 'mia')) ->> 'ok')::boolean,
  'Bokstaver er ikke et tall');
select test.ok(
  (public.offer_pairing((select verdi from tall where navn = 'familie'), lpad(((((select verdi from tall where navn = 'tallet')::int) + 1) % 1000000)::text, 6, '0'),
    (select verdi from tall where navn = 'mia')) ->> 'message') like 'Tallet er feil%',
  'Et annet tall er feil');
reset role;
select test.logout();
select test.ok((select count(*) from public.code_attempts where user_id = '12121212-0000-0000-0000-000000000001') = 2, 'To feil forsøk er lagret');

-- Kari skriver tallet med mellomrom og velger Mia. Telefonen viser familien og barnet.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000001');
update public.members set display_name = 'Kari' where user_id = auth.uid();
select test.ok(
  public.offer_pairing((select verdi from tall where navn = 'familie'),
    ' ' || substr((select verdi from tall where navn = 'tallet'), 1, 3) || ' ' || substr((select verdi from tall where navn = 'tallet'), 4, 3),
    (select verdi from tall where navn = 'mia'))
  = jsonb_build_object('ok', true, 'child_name', 'Mia'),
  'Kari kobler telefonen til Mia');
-- Hun kan skrive det på nytt, for eksempel hvis hun valgte feil barn.
select test.ok((public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'tallet'), (select verdi from tall where navn = 'mia')) ->> 'ok')::boolean,
  'Samme familie kan skrive tallet på nytt');
-- Den fremmede gjetter riktig, men tallet er allerede skrevet inn av en annen familie.
select test.login('12121212-0000-0000-0000-000000000002');
select test.ok((public.offer_pairing((select verdi from tall where navn = 'fremmed'), (select verdi from tall where navn = 'tallet'), (select verdi from tall where navn = 'ola')) ->> 'message') like 'Tallet er feil%',
  'En annen familie kan ikke ta et tall som er skrevet inn');
select test.login('12121212-0000-0000-0000-000000000003');
select test.ok(public.pairing_status() - 'expires_at'
  = jsonb_build_object('status', 'offered', 'family_name', 'Familien Tall', 'child_name', 'Mia', 'parent_name', 'Kari'),
  'Telefonen viser familien, barnet og hvem som skrev tallet');
select test.ok(public.family_role((select verdi from tall where navn = 'familie')) is null, 'Telefonen er ikke med før den sier ja');
select test.ok(count(*) = 0, 'Telefonen ser ingen barn før den sier ja') from public.children;

-- Telefonen sier ja og blir Mia i familien.
select test.ok(public.confirm_pairing(true)
  = jsonb_build_object('ok', true, 'accepted', true, 'family_id', (select verdi from tall where navn = 'familie')),
  'Telefonen sier ja');
select test.ok(public.family_role((select verdi from tall where navn = 'familie')) = 'child', 'Telefonen er barn i familien');
select test.ok(public.my_child_id() = (select verdi from tall where navn = 'mia'), 'Telefonen er Mia');
select test.ok((select array_agg(name) from public.children) = array['Mia'], 'Telefonen ser bare Mia');
select test.ok(public.pairing_status() ->> 'status' = 'none', 'Tallet er brukt opp');
select test.ok(not (public.confirm_pairing(true) ->> 'ok')::boolean, 'Ja to ganger gir ikke noe mer');
reset role;
select test.logout();
select test.ok(
  (select email || '|' || role || '|' || display_name || '|' || via from public.members
   where user_id = '12121212-0000-0000-0000-000000000003') = '|child|Mia|code',
  'Telefonen er med som en telefon uten e-post');
select test.ok(not exists (select 1 from public.pairings where user_id = '12121212-0000-0000-0000-000000000003'), 'Raden er slettet');

-- Telefonen er allerede med, og et nytt tall fra den kan ikke kobles til samme familie igjen.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000003');
insert into tall select 'igjen', public.start_pairing() ->> 'number';
select test.login('12121212-0000-0000-0000-000000000001');
select test.ok((public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'igjen'), (select verdi from tall where navn = 'mia')) ->> 'message')
  = 'Telefonen er allerede med i familien.', 'En telefon som er med, kobles ikke til to ganger');
reset role;
select test.logout();
delete from public.pairings where user_id = '12121212-0000-0000-0000-000000000003';

-- En fremmed gjetter tallet til en annen telefon. Telefonen viser den fremmede familien og sier nei.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
insert into tall select 'gjettet', public.start_pairing() ->> 'number';
select test.login('12121212-0000-0000-0000-000000000002');
select test.ok((public.offer_pairing((select verdi from tall where navn = 'fremmed'), (select verdi from tall where navn = 'gjettet'), (select verdi from tall where navn = 'ola')) ->> 'ok')::boolean,
  'Den fremmede skriver inn et tall han har gjettet');
select test.login('12121212-0000-0000-0000-000000000004');
select test.ok(public.pairing_status() ->> 'family_name' = 'Familien Fremmed', 'Telefonen viser hvilken familie den blir med i');
select test.ok(public.confirm_pairing(false) = jsonb_build_object('ok', true, 'accepted', false), 'Telefonen sier nei');
select test.ok(public.family_role((select verdi from tall where navn = 'fremmed')) is null, 'Telefonen ble ikke med hos den fremmede');
select test.ok(public.pairing_status() ->> 'status' = 'none', 'Et nei sletter tallet');
select test.login('12121212-0000-0000-0000-000000000002');
select test.ok(not (public.offer_pairing((select verdi from tall where navn = 'fremmed'), (select verdi from tall where navn = 'gjettet'), (select verdi from tall where navn = 'ola')) ->> 'ok')::boolean,
  'Tallet kan ikke brukes etter et nei');
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.members where user_id = '12121212-0000-0000-0000-000000000004'), 'Telefonen er ikke med i noen familie');

-- Et tall som er gått ut, virker ikke, verken for forelderen eller for telefonen.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
insert into tall select 'gammelt', public.start_pairing() ->> 'number';
reset role;
select test.logout();
update public.pairings set expires_at = now() - interval '1 second' where user_id = '12121212-0000-0000-0000-000000000004';
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
select test.ok(public.pairing_status() ->> 'status' = 'none', 'Et gammelt tall er borte for telefonen');
select test.login('12121212-0000-0000-0000-000000000001');
select test.ok(not (public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'gammelt'), (select verdi from tall where navn = 'mia')) ->> 'ok')::boolean,
  'Kari kan ikke bruke et gammelt tall');
reset role;
select test.logout();
-- Gamle tall fra andre telefoner ryddes når et nytt lages.
update public.pairings set expires_at = now() - interval '1 second' where user_id = '12121212-0000-0000-0000-000000000006';
-- Skrevet inn i tide, men ja kommer for sent.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
insert into tall select 'sent', public.start_pairing() ->> 'number';
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.pairings where expires_at < now()), 'Gamle tall ryddes når et nytt lages');
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000001');
select test.ok((public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'sent'), (select verdi from tall where navn = 'mia')) ->> 'ok')::boolean,
  'Kari skriver inn tallet i tide');
reset role;
select test.logout();
select test.ok((select expires_at > now() + interval '4 minutes' from public.pairings where user_id = '12121212-0000-0000-0000-000000000004'),
  'Telefonen har minst fem minutter på å si ja');
update public.pairings set expires_at = now() - interval '1 second' where user_id = '12121212-0000-0000-0000-000000000004';
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
select test.ok((public.confirm_pairing(true) ->> 'message') like 'Tallet er gått ut%', 'Ja etter at tallet har gått ut');
select test.ok(public.family_role((select verdi from tall where navn = 'familie')) is null, 'Telefonen ble ikke med');
reset role;
select test.logout();

-- Når familien slettes, slettes tallene som er skrevet inn for den.
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
insert into tall select 'slettes', public.start_pairing() ->> 'number';
select test.login('12121212-0000-0000-0000-000000000002');
select public.offer_pairing((select verdi from tall where navn = 'fremmed'), (select verdi from tall where navn = 'slettes'), (select verdi from tall where navn = 'ola'));
select public.delete_family((select verdi from tall where navn = 'fremmed'), 'Familien Fremmed');
select test.login('12121212-0000-0000-0000-000000000004');
select test.ok(public.pairing_status() ->> 'status' = 'none', 'Tallet er borte når familien er slettet');
select test.ok(not (public.confirm_pairing(true) ->> 'ok')::boolean, 'Telefonen kan ikke bli med i en slettet familie');
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.pairings where family_id = (select verdi from tall where navn = 'fremmed')), 'Ingen tall for den slettede familien');

-- Høyst 10 feil forsøk i timen, sammen med kodene. Kari har 3 fra før (to over og det gamle tallet).
set role authenticated;
select test.login('12121212-0000-0000-0000-000000000004');
insert into tall select 'grense', public.start_pairing() ->> 'number';
select test.login('12121212-0000-0000-0000-000000000001');
do $$
begin
  for n in 1..7 loop
    perform public.offer_pairing((select verdi from tall where navn = 'familie'), 'x', (select verdi from tall where navn = 'mia'));
  end loop;
end $$;
select test.ok((public.offer_pairing((select verdi from tall where navn = 'familie'), (select verdi from tall where navn = 'grense'), (select verdi from tall where navn = 'mia')) ->> 'message')
  like 'For mange feil forsøk%', 'Etter 10 feil forsøk hjelper ikke et riktig tall');
select test.ok(public.redeem_code('AAAAA-AAAAA') ->> 'message' like 'For mange feil forsøk%', 'Kodene er stengt for Kari også');
reset role;
select test.logout();
delete from public.code_attempts where user_id = '12121212-0000-0000-0000-000000000001';
delete from public.pairings where user_id in ('12121212-0000-0000-0000-000000000004', '12121212-0000-0000-0000-000000000006');
