-- Pause eller ferieuke for et barn (F-01, fra 1.33.0). Familien Hauge (f-20) har den voksne Randi og barna Ida
-- og Jon. Begge har uke fra i dag. Randi setter Ida på pause midt i uken. Sjekker at uken får pausen, at det
-- Ida ikke har huket av, forsvinner, at det hun har huket av og ekstra oppgaver blir, at hun ikke kan velge
-- eller endre pausen, at ekstra oppgaver venter, at Jon ikke merker noe, og at oppgavene kommer tilbake når
-- pausen tas bort. js/logic.test.js tester de samme reglene i appen.

create temporary table dag20 as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag20 to authenticated, service_role;

insert into public.families (id, name) values ('f-20', 'Familien Hauge');
insert into public.adults (family_id, id, name, position) values ('f-20', 'randi', 'Randi', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, payer_mode)
  select c.id, 'f-20', c.name, c.pos, d, 7, 6, 'randi'
  from dag20, (values ('hauge-ida', 'Ida', 0), ('hauge-jon', 'Jon', 1)) as c(id, name, pos);
insert into public.chores (id, family_id, child_id, title, amount_kr, position, choice_group, choice_pick) values
  ('hauge-oppvask', 'f-20', 'hauge-ida', 'Ta oppvasken', 30, 1, null, null),
  ('hauge-seng', 'f-20', 'hauge-ida', 'Re opp sengen', 10, 2, null, null),
  ('hauge-soppel', 'f-20', null, 'Bær ut søppelet', 20, 3, null, null),
  ('hauge-rydd-a', 'f-20', 'hauge-ida', 'Rydd stuen', 25, 4, 'Rydding', 1),
  ('hauge-rydd-b', 'f-20', 'hauge-ida', 'Rydd gangen', 25, 5, 'Rydding', 1);
-- Ida har en ekstra oppgave som er godkjent, og et anbud med ny pris som hun svarer på senere.
insert into public.missions (id, family_id, child_id, title, solution, price_kr, amount_kr, status, decided_at) values
  ('hauge-m1', 'f-20', 'hauge-ida', 'Vaske bilen', 'Med svamp', 60, 60, 'accepted', now());
insert into public.missions (id, family_id, child_id, title, solution, price_kr, offer_kr, status) values
  ('hauge-m2', 'f-20', 'hauge-ida', 'Rydde boden', 'Sortere alt', 80, 50, 'countered');
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-20', 'randi@hauge.no', 'parent', 'Randi', null),
  ('f-20', 'ida@hauge.no', 'child', 'Ida', 'hauge-ida'),
  ('f-20', 'jon@hauge.no', 'child', 'Jon', 'hauge-jon');
insert into auth.users (id, email, email_confirmed_at) values
  ('20202020-0000-0000-0000-000000000001', 'randi@hauge.no', now()),
  ('20202020-0000-0000-0000-000000000002', 'ida@hauge.no', now()),
  ('20202020-0000-0000-0000-000000000003', 'jon@hauge.no', now());

-- Pausen er begge datoene eller ingen, siste dag er ikke før første, og den varer høyst et år.
select test.throws($$update public.children set pause_from = (select d from dag20) where id = 'hauge-ida'$$, 'Pause uten siste dag');
select test.throws($$update public.children set pause_until = (select d from dag20) where id = 'hauge-ida'$$, 'Pause uten første dag');
select test.throws($$update public.children set pause_from = (select d from dag20), pause_until = (select d - 1 from dag20) where id = 'hauge-ida'$$,
  'Siste dag før første');
select test.throws($$update public.children set pause_from = (select d from dag20), pause_until = (select d + 367 from dag20) where id = 'hauge-ida'$$,
  'Pause i mer enn et år');
select test.ok((select pause_from is null and pause_until is null from public.children where id = 'hauge-ida'), 'Ida har ingen pause ennå');

select public.maintain_periods();
select test.ok(not (select paused from public.periods, dag20 where id = 'hauge-ida_' || d), 'Idas uke er ikke på pause');
select test.ok((select count(*) from public.chore_instances, dag20 where period_id = 'hauge-ida_' || d and mission_id is null) = 3,
  'Ida har tre oppgaver');
select test.ok((select instance_id from public.missions where id = 'hauge-m1') is not null, 'Den ekstra oppgaven ligger i uken');

-- Alle tre blir med. Ida huker av oppvasken og velger en rydding. Jon tar søppelet.
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Randi får rolle');
reset role;
select test.logout();
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000003');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Jon får rolle');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-hauge-jon_' || d || '-hauge-soppel' from dag20), 'checked', true));
reset role;
select test.logout();
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Ida får rolle');
select public.child_action('set_checked', jsonb_build_object(
  'instance_id', (select 'i-hauge-ida_' || d || '-hauge-oppvask' from dag20), 'checked', true));
select public.child_action('pick', jsonb_build_object('period_id', (select 'hauge-ida_' || d from dag20), 'chore_id', 'hauge-rydd-a'));
reset role;
select test.logout();
select test.ok((select status from public.chore_instances, dag20 where id = 'i-hauge-ida_' || d || '-hauge-soppel') = 'taken',
  'Jon har tatt søppelet fra Ida');

-- Randi setter Ida på pause denne uken. Ida åpner appen.
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000001');
update public.children set pause_from = (select d from dag20), pause_until = (select d + 6 from dag20) where id = 'hauge-ida';
select test.ok((select pause_until - pause_from from public.children where id = 'hauge-ida') = 6, 'Randi setter pausen');
reset role;
select test.logout();
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000002');
select public.child_action('maintain', '{}'::jsonb);
select test.ok((select paused from public.periods, dag20 where id = 'hauge-ida_' || d), 'Idas uke er på pause');
select test.ok((select requirements from public.periods, dag20 where id = 'hauge-ida_' || d) = '{"fixedIds":[],"groups":[]}'::jsonb,
  'Uken på pause har ingen krav');
select test.ok((select array_agg(coalesce(chore_id, mission_id) order by coalesce(chore_id, mission_id)) from public.chore_instances, dag20
    where period_id = 'hauge-ida_' || d) = array['hauge-m1', 'hauge-oppvask'],
  'Oppvasken hun huket av og den ekstra oppgaven blir. Resten er borte');
select test.ok((select checked and status = 'open' from public.chore_instances, dag20 where id = 'i-hauge-ida_' || d || '-hauge-oppvask'),
  'Oppvasken er fortsatt huket av');
-- Hun kan ikke velge, og hun kan ikke ta bort pausen.
select test.throws_with($$select public.child_action('pick', jsonb_build_object('period_id', (select 'hauge-ida_' || d from dag20), 'chore_id', 'hauge-rydd-b'))$$,
  'pause', 'Ida velger en oppgave i uken på pause');
update public.periods set paused = false where id = (select 'hauge-ida_' || d from dag20);
select test.ok((select paused from public.periods, dag20 where id = 'hauge-ida_' || d), 'Ida kan ikke ta pausen av uken');
update public.children set pause_from = null, pause_until = null where id = 'hauge-ida';
reset role;
select test.logout();
select test.ok((select pause_from from public.children where id = 'hauge-ida') is not null, 'Ida kan ikke ta bort pausen på seg selv');

-- Jon merker ingenting. Søppelet han tok, er fortsatt hans.
select test.ok(not (select paused from public.periods, dag20 where id = 'hauge-jon_' || d), 'Jons uke er ikke på pause');
select test.ok((select checked from public.chore_instances, dag20 where id = 'i-hauge-jon_' || d || '-hauge-soppel'), 'Jon har fortsatt søppelet');

-- Et anbud Ida sier ja til under pausen, venter til neste uke uten pause.
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000002');
select public.child_action('answer_offer', jsonb_build_object('mission_id', 'hauge-m2', 'accept', true));
reset role;
select test.logout();
select test.ok((select status = 'accepted' and instance_id is null from public.missions where id = 'hauge-m2'),
  'Anbudet er godkjent, men venter utenfor uken på pause');
select public.maintain_periods();
select test.ok((select instance_id is null from public.missions where id = 'hauge-m2'), 'Vedlikeholdet legger det ikke i uken på pause');

-- En ny kjøring endrer ingen rader i uken på pause, så sanntid ikke går i ring (LIVE-01).
create temporary table rader20 as
  select (select p.xmin::text from public.periods p, dag20 where p.id = 'hauge-ida_' || d) as uke,
         (select string_agg(i.id || ':' || i.xmin::text, ',' order by i.id) from public.chore_instances i, dag20
           where i.period_id = 'hauge-ida_' || d) as oppgaver;
select public.maintain_periods();
select test.ok((select p.xmin::text from public.periods p, dag20 where p.id = 'hauge-ida_' || d) = (select uke from rader20),
  'Uken på pause endres ikke av en ny kjøring');
select test.ok((select string_agg(i.id || ':' || i.xmin::text, ',' order by i.id) from public.chore_instances i, dag20
    where i.period_id = 'hauge-ida_' || d) = (select oppgaver from rader20), 'Oppgavene endres ikke av en ny kjøring');

-- Randi tar bort pausen. Oppgavene kommer tilbake, søppelet er fortsatt tatt av Jon, og anbudet kommer i uken.
set role authenticated;
select test.login('20202020-0000-0000-0000-000000000001');
update public.children set pause_from = null, pause_until = null where id = 'hauge-ida';
select public.maintain_periods();
reset role;
select test.logout();
select test.ok(not (select paused from public.periods, dag20 where id = 'hauge-ida_' || d), 'Uken er ikke på pause lenger');
select test.ok((select requirements -> 'fixedIds' from public.periods, dag20 where id = 'hauge-ida_' || d) = '["hauge-oppvask", "hauge-seng", "hauge-soppel"]'::jsonb,
  'Kravene er tilbake');
select test.ok((select checked from public.chore_instances, dag20 where id = 'i-hauge-ida_' || d || '-hauge-oppvask'), 'Oppvasken er fortsatt huket av');
select test.ok((select status from public.chore_instances, dag20 where id = 'i-hauge-ida_' || d || '-hauge-seng') = 'open', 'Sengen er tilbake');
select test.ok((select status from public.chore_instances, dag20 where id = 'i-hauge-ida_' || d || '-hauge-soppel') = 'taken',
  'Søppelet er tilbake, tatt av Jon');
select test.ok((select instance_id from public.missions where id = 'hauge-m2') = (select 'i-hauge-ida_' || d || '-hauge-m2' from dag20),
  'Anbudet kommer i uken når pausen er over');

-- En uke som er over, står fast. Pausen på barnet endrer den ikke.
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, menu_created, closed, requirements_frozen, paused)
  select 'hauge-ida_' || (d - 7), 'f-20', 'hauge-ida', d - 7, d - 1, -1, true, true, true, true from dag20;
select public.maintain_periods();
select test.ok((select paused from public.periods, dag20 where id = 'hauge-ida_' || (d - 7)), 'En uke som er over, er fortsatt på pause');

-- En pause som kommer, endrer ikke uken som pågår.
update public.children set pause_from = (select d + 7 from dag20), pause_until = (select d + 13 from dag20) where id = 'hauge-ida';
select public.maintain_periods();
select test.ok(not (select paused from public.periods, dag20 where id = 'hauge-ida_' || d), 'En pause neste uke gjelder ikke denne uken');

-- Testene etter denne filen bruker ikke familien Hauge.
update public.children set pause_from = null, pause_until = null where id = 'hauge-ida';
