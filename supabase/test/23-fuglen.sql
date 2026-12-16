set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_personality='calm'), 'Rolig fra start');
select public.child_action('set_bird','{"child_id":"fugl","name":"Pip","quiet":true,"personality":"cool"}');
select test.throws_with($$select public.child_action('set_bird','{"child_id":"fugl","name":"Pip","quiet":false,"personality":"unknown"}')$$,'personlighet','Avvis ukjent personlighet');
select test.throws_with($$select public.child_action('set_bird','{"child_id":"per","name":"Pip","quiet":true,"personality":"silent"}')$$,'velg hvilket barn','Søsken kan ikke endre personlighet');
select public.child_action('set_bird', '{"child_id":"fugl","name":" Pip ","quiet":true,"outfit":"base"}');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"per","name":"Min","quiet":false,"outfit":"auto"}')$$, 'velg hvilket barn', 'Kan ikke endre søsken');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"fugl","name":"Pip","quiet":false,"outfit":"stars"}')$$, 'velg et antrekk', 'Låst antrekk');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"fugl","name":"1234567890123456789012345","quiet":false,"outfit":"auto"}')$$, 'sjekk navnet', 'Maks 24 tegn');
select public.child_action('set_bird_goal','{"child_id":"fugl","goal":"shades"}');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_goal='shades' and bird_name='Pip' and bird_wardrobe is null),'Mål endrer ikke antrekket');
select test.throws_with($$select public.child_action('set_bird_goal','{"child_id":"per","goal":"bow"}')$$,'velg hvilket barn','Søsken kan ikke endre målet');
select test.throws_with($$select public.child_action('set_bird_goal','{"child_id":"fugl","goal":"cap"}')$$,'gyldig plaggmål','Avvis gratis plagg som mål');
select test.throws_with($$select public.child_action('set_bird_goal','{"child_id":"fugl"}')$$,'gyldig plaggmål','Manglende felt fjerner ikke målet');
reset role;
select test.logout();
set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_personality='cool'), 'Eldre klient og ny innlogging beholder personlighet');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_personality='calm'), 'Uavhengig personlighet i annen familie');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_name='Pip' and bird_quiet and bird_outfit='base'), 'Samme fugl ved ny innlogging');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_goal='shades'),'Målet følger profilen');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_goal is null),'Målet er separat i annen familie');
select public.child_action('set_bird_goal','{"child_id":"fugl","goal":null}');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_goal is null),'Målet kan fjernes');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_name='' and not bird_quiet and bird_outfit='auto'), 'Egen fugl i annen familie');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl-berg","clothes":{"head":"detective","neck":"","tail":"","effect":""}}')$$, 'ekstraoppgave', 'Hatten krever en godkjent egenoppgave');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl-berg","clothes":{"head":"","neck":"","tail":"","effect":"shades"}}')$$, 'flere godkjente', 'Solbriller krever 25 oppgaver');
reset role;
select test.logout();

-- Opptjent antrekk på samme konto, i den andre familien.
begin;
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, closed, menu_created, requirements_frozen)
values ('fugl-berg_2020-01-01','f-2','fugl-berg','2020-01-01','2020-01-07',-300,true,true,true);
insert into public.chore_instances (id, chore_id, family_id, child_id, period_id, origin_period_id, title, amount_kr, status, submitted_on)
values ('i-fugl-berg_2020-01-01-berg-felles','berg-felles','f-2','fugl-berg','fugl-berg_2020-01-01','fugl-berg_2020-01-01','Rydde',0,'approved','2020-01-07');
insert into public.chore_instances (id, chore_id, family_id, child_id, period_id, origin_period_id, title, amount_kr, status, submitted_on)
select 'i-fugl-berg_2020-01-01-test'||n, 'test'||n, 'f-2','fugl-berg','fugl-berg_2020-01-01','fugl-berg_2020-01-01','Rydde',0,'approved','2020-01-07'
from generate_series(1,99) n;
insert into public.missions (id, family_id, child_id, title, solution, price_kr, status, amount_kr)
values ('egen149','f-2','fugl-berg','Vaske','Såpe',10,'accepted',10);
insert into public.chore_instances (id, mission_id, family_id, child_id, period_id, origin_period_id, title, amount_kr, status, submitted_on)
values ('i-fugl-berg_2020-01-01-egen149','egen149','f-2','fugl-berg','fugl-berg_2020-01-01','fugl-berg_2020-01-01','Vaske',10,'approved','2020-01-07');
set local role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","favorite":true,"clothes":{"head":"santa","neck":"holly","tail":"","effect":"snow"}}');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_favorite=bird_wardrobe and bird_favorite->>'head'='santa'),'Juleantrekk kan lagres som favoritt');
select public.child_action('set_bird', '{"child_id":"fugl-berg","name":"Lyn","quiet":false,"outfit":"bow"}');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_outfit='bow'), 'En hel uke gir sløyfe');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","clothes":{"head":"phones","neck":"cape","tail":"bow","effect":"shades"}}');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","clothes":{"head":"detective","neck":"","tail":"","effect":""}}');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","favorite":true,"clothes":{"head":"detective","neck":"","tail":"","effect":""}}');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","clothes":null}');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_favorite->>'head'='detective' and bird_wardrobe is null),'Automatisk antrekk beholder favoritten');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl-berg","favorite":true,"clothes":null}')$$,'velg et antrekk','Favoritten må være et konkret antrekk');
select public.child_action('set_wardrobe','{"child_id":"fugl-berg","favorite":false,"clothes":{"head":"detective","neck":"","tail":"","effect":""}}');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_favorite is null),'Favoritt kan fjernes');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_wardrobe->>'head'='detective'),'Godkjent ekstraoppgave gir detektivhatt');
rollback;

-- Garderoben ligger på barnets profil. Gamle klienter skal ikke slette klærne.
set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl","clothes":{"head":"","neck":"cape","tail":"","effect":""}}')$$,'flere godkjente oppgaver','Kappen er låst');
select public.child_action('set_wardrobe', '{"child_id":"fugl","clothes":{"head":"cap","neck":"bandana","tail":"","effect":""}}');
select public.child_action('set_bird', '{"child_id":"fugl","name":"Lyn","quiet":true,"outfit":"base"}');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"per","clothes":null}')$$, 'velg hvilket barn','Ingen tilgang til søsken');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl","clothes":{"head":"cap","neck":"bandana","tail":"","effect":"stars"}}')$$,'velg et antrekk','Ett låst plagg avviser hele kombinasjonen');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl","clothes":{"head":"scarf","neck":"","tail":"","effect":""}}')$$,'ukjent plagg','Feil kategori');
select test.throws_with($$select public.child_action('set_wardrobe','{"child_id":"fugl","clothes":{"head":"","neck":"","tail":"","effect":"","bonus":1}}')$$,'ukjent plagg','Ingen ekstra nøkler');
reset role;
select test.logout();
set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_name='Lyn' and bird_wardrobe='{"head":"cap","neck":"bandana","tail":"","effect":""}'::jsonb),'Samme klær etter innlogging og eldre klient');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_wardrobe is null),'Familiene er adskilt');
select public.child_action('set_wardrobe','{"child_id":"fugl","clothes":null}');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_wardrobe is null and bird_outfit='auto'),'Automatisk antrekk');
reset role;
select test.logout();
