set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select public.child_action('set_bird', '{"child_id":"fugl","name":" Pip ","quiet":true,"outfit":"base"}');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"per","name":"Min","quiet":false,"outfit":"auto"}')$$, 'velg hvilket barn', 'Kan ikke endre søsken');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"fugl","name":"Pip","quiet":false,"outfit":"stars"}')$$, 'velg et antrekk', 'Låst antrekk');
select test.throws_with($$select public.child_action('set_bird', '{"child_id":"fugl","name":"1234567890123456789012345","quiet":false,"outfit":"auto"}')$$, 'sjekk navnet', 'Maks 24 tegn');
reset role;
select test.logout();
set role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok(exists(select 1 from public.children where id='fugl' and bird_name='Pip' and bird_quiet and bird_outfit='base'), 'Samme fugl ved ny innlogging');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_name='' and not bird_quiet and bird_outfit='auto'), 'Egen fugl i annen familie');
reset role;
select test.logout();

-- Opptjent antrekk på samme konto, i den andre familien.
begin;
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, closed, menu_created, requirements_frozen)
values ('fugl-berg_2020-01-01','f-2','fugl-berg','2020-01-01','2020-01-07',-300,true,true,true);
insert into public.chore_instances (id, chore_id, family_id, child_id, period_id, origin_period_id, title, amount_kr, status, submitted_on)
values ('i-fugl-berg_2020-01-01-berg-felles','berg-felles','f-2','fugl-berg','fugl-berg_2020-01-01','fugl-berg_2020-01-01','Rydde',0,'approved','2020-01-07');
set local role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select public.child_action('set_bird', '{"child_id":"fugl-berg","name":"Lyn","quiet":false,"outfit":"bow"}');
select test.ok(exists(select 1 from public.children where id='fugl-berg' and bird_outfit='bow'), 'En hel uke gir sløyfe');
rollback;
