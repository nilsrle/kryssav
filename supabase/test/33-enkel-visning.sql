-- Alderstilpasset barnevisning (1.76.0): bird_hidden og child_action('set_bird_hidden').

begin;

select test.ok(exists(
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'children' and column_name = 'bird_hidden'
), 'Kolonnen children.bird_hidden finnes');

create temporary table dag33 on commit drop as
  select (now() at time zone 'Europe/Oslo')::date as d;
grant select on dag33 to authenticated;

insert into public.families (id, name) values ('f-33', 'Familien Ungdom');
insert into public.adults (family_id, id, name, position) values ('f-33', 'mor-33', 'Mor', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode, bird_name, bird_personality)
  select 'sara33', 'f-33', 'Sara', 0, d, 7, 6, 0, 0, 'mor-33', 'Pip', 'cool' from dag33;
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-33', 'mor@ungdom.no', 'parent', 'Mor', null),
  ('f-33', 'sara@ungdom.no', 'child', 'Sara', 'sara33');
insert into auth.users (id, email, email_confirmed_at) values
  ('33333333-0000-0000-0000-000000000001', 'mor@ungdom.no', now()),
  ('33333333-0000-0000-0000-000000000002', 'sara@ungdom.no', now());

select test.ok((select bird_hidden = false from public.children where id = 'sara33'), 'Standard er bird_hidden = false');

set role authenticated;
select test.login('33333333-0000-0000-0000-000000000001');
select test.accept_invites();
select test.login('33333333-0000-0000-0000-000000000002');
select test.accept_invites();

-- Ugyldig payload avvises.
select test.throws_with($$select public.child_action('set_bird_hidden', '{}'::jsonb)$$,
  'velg en visning', 'Manglende hidden avvises');
select test.throws_with($$select public.child_action('set_bird_hidden', jsonb_build_object('hidden', 'ja'))$$,
  'velg en visning', 'Tekst som hidden avvises');

-- Barnet slår på enkel visning uten at navn/personlighet forsvinner.
select public.child_action('set_bird_hidden', jsonb_build_object('hidden', true));
reset role;
select test.logout();

select test.ok((select bird_hidden = true and bird_name = 'Pip' and bird_personality = 'cool'
  from public.children where id = 'sara33'), 'Enkel visning lagret uten å slette navn eller personlighet');

-- Barnet slår tilbake til visning med fugl.
set role authenticated;
select test.login('33333333-0000-0000-0000-000000000002');
select public.child_action('set_bird_hidden', jsonb_build_object('hidden', false));
reset role;
select test.logout();

select test.ok((select bird_hidden = false and bird_name = 'Pip'
  from public.children where id = 'sara33'), 'Visning med fugl gjenopprettet');

-- Forelder kan ikke kalle child_action('set_bird_hidden').
set role authenticated;
select test.login('33333333-0000-0000-0000-000000000001');
select test.throws_with($$select public.child_action('set_bird_hidden', jsonb_build_object('hidden', true))$$,
  'bare barnet kan gjøre dette', 'Forelder avvises fra set_bird_hidden');
reset role;
select test.logout();

-- Anon har ikke tilgang til child_action.
set role anon;
select test.login(null, 'anon');
select test.throws($$select public.child_action('set_bird_hidden', jsonb_build_object('hidden', true))$$,
  'Anon kan ikke kalle child_action');
reset role;
select test.logout();

rollback;
