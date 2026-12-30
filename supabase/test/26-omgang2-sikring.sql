-- Omgang 2 av kodegjennomgangen (1.62.0): deterministisk flytting (move), streng unpick,
-- case-insensitiv unik allowed_emails, manglende FK-indekser, kollisjonssikker approve_week og maks forsøk i push_outbox.

create temporary table idag26 as select (now() at time zone 'Europe/Oslo')::date as d;
grant select on idag26 to authenticated;

insert into public.families (id, name) values ('f-26', 'Familien Fjell');
insert into public.adults (family_id, id, name, position) values ('f-26', 'kari', 'Kari', 0);
insert into public.children (id, family_id, name, position, anchor_date, cycle_days, stay_days, bonus_amount, bonus_chores, payer_mode)
  select 'ask', 'f-26', 'Ask', 0, d, 7, 6, 0, 0, 'kari' from idag26;
insert into public.chores (id, family_id, child_id, title, amount_kr, position, choice_group, choice_pick) values
  ('fjell-a', 'f-26', 'ask', 'Rydde gangen', 20, 0, null, null),
  ('fjell-b', 'f-26', 'ask', 'Støvsuge', 30, 0, null, null),
  ('fjell-c', 'f-26', 'ask', 'Ta ut søppel', 25, 0, 'Velg én', 1),
  ('fjell-d', 'f-26', 'ask', 'Tørke bord', 25, 0, 'Velg én', 1);
insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
  ('f-26', 'kari@fjell.test', 'parent', 'Kari', null),
  ('f-26', 'ask@fjell.test', 'child', 'Ask', 'ask');
insert into auth.users (id, email, email_confirmed_at) values
  ('26262626-0000-0000-0000-000000000001', 'kari@fjell.test', now()),
  ('26262626-0000-0000-0000-000000000002', 'ask@fjell.test', now());

-- Case-insensitiv unik e-post i familien.
select test.throws(
  $$insert into public.allowed_emails (family_id, email, role, display_name) values ('f-26', 'KARI@fjell.test', 'parent', 'Kari 2')$$,
  'Tillater ikke samme e-post med store bokstaver i samme familie'
);

-- Alle 11 fremmednøkkel-indekser finnes.
select test.ok(
  to_regclass('public.allowed_emails_family_lower_email') is not null
  and to_regclass('public.allowed_emails_child') is not null
  and to_regclass('public.chores_child') is not null
  and to_regclass('public.deleted_members_family') is not null
  and to_regclass('public.duties_child') is not null
  and to_regclass('public.families_created_by') is not null
  and to_regclass('public.join_codes_child') is not null
  and to_regclass('public.members_child') is not null
  and to_regclass('public.pairings_child') is not null
  and to_regclass('public.push_outbox_family') is not null
  and to_regclass('public.push_outbox_user') is not null
  and to_regclass('public.push_outbox_child') is not null,
  'Alle nye indekser finnes'
);

-- Logg inn Kari og Ask.
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000001');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Kari får rolle');
reset role;
select test.logout();

set role authenticated;
select test.login('26262626-0000-0000-0000-000000000002');
select test.accept_invites();
select test.ok((public.claim_membership() ->> 'ok')::boolean, 'Ask får rolle');
select public.child_action('maintain', '{}'::jsonb);

-- Begge faste oppgaver starter med sort_order = 0. move må bytte plass og gi ulike sort_order.
select public.child_action('move', jsonb_build_object('instance_id', (select 'i-ask_' || d || '-fjell-b' from idag26), 'direction', -1));
reset role;
select test.logout();

select test.ok((
  select array_agg(chore_id order by sort_order asc, id asc)
  from public.chore_instances
  where child_id = 'ask' and status = 'open'
) = array['fjell-b', 'fjell-a'], 'move bytter plass også når sort_order var lik fra start');
select test.ok((
  select count(distinct sort_order) from public.chore_instances where child_id = 'ask' and status = 'open'
) = 2, 'move gir ulike sort_order etter byttet');

-- unpick avviser avhuket eller ikke-eksisterende oppgave uten å ødelegge periods.picks.
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000002');
select public.child_action('pick', jsonb_build_object('period_id', (select 'ask_' || d from idag26), 'chore_id', 'fjell-c'));
select public.child_action('set_checked', jsonb_build_object('instance_id', (select 'i-ask_' || d || '-fjell-c' from idag26), 'checked', true));
select test.throws_with(
  $$select public.child_action('unpick', jsonb_build_object('period_id', (select 'ask_' || d from idag26), 'chore_id', 'fjell-c'))$$,
  'ikke velges bort',
  'Kan ikke velge bort en avhuket oppgave'
);
select test.throws_with(
  $$select public.child_action('unpick', jsonb_build_object('period_id', (select 'ask_' || d from idag26), 'chore_id', 'fjell-d'))$$,
  'ikke velges bort',
  'Kan ikke velge bort en oppgave som ikke er valgt'
);
reset role;
select test.logout();

select test.ok((
  select picks->'Velg én' from public.periods where id = (select 'ask_' || d from idag26)
) = '["fjell-c"]'::jsonb, 'periods.picks beholdes når unpick avvises');

-- approve_week med kolliderende eller tom id lager alltid en ny utbetalingsrad (ingen taus on conflict do nothing).
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000002');
select public.child_action('submit_week', jsonb_build_object('period_id', (select 'ask_' || d from idag26)));
reset role;
select test.logout();

-- Første godkjenning av fjell-c med eksplisitt id, deretter markert betalt så neste godkjenning må opprette ny rad.
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object('id', 'pay-ask_' || d || '-kollisjon', 'period_id', 'ask_' || d,
    'amount_kr', 25, 'bonus_kr', 0, 'chore_kr', 25, 'payer', 'kari', 'detail', '[]'::jsonb) from idag26),
  (select array['i-ask_' || d || '-fjell-c'] from idag26)
);
update public.payouts set paid = true, paid_at = now() where family_id = 'f-26' and not paid;
reset role;
select test.logout();

-- En oppgave til godkjennes senere i samme uke, men klienten sender samme id (kollisjon).
update public.chore_instances set status = 'pending', checked = true
  where id = (select 'i-ask_' || d || '-fjell-a' from idag26);
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object('id', 'pay-ask_' || d || '-kollisjon', 'period_id', 'ask_' || d,
    'amount_kr', 20, 'bonus_kr', 0, 'chore_kr', 20, 'payer', 'kari', 'detail', '[]'::jsonb) from idag26),
  (select array['i-ask_' || d || '-fjell-a'] from idag26)
);
update public.payouts set paid = true, paid_at = now() where family_id = 'f-26' and not paid;
reset role;
select test.logout();

-- Enda en oppgave godkjennes uten id i p_payout.
update public.chore_instances set status = 'pending', checked = true
  where id = (select 'i-ask_' || d || '-fjell-b' from idag26);
set role authenticated;
select test.login('26262626-0000-0000-0000-000000000001');
select public.approve_week(
  (select jsonb_build_object('period_id', 'ask_' || d,
    'amount_kr', 30, 'bonus_kr', 0, 'chore_kr', 30, 'payer', 'kari', 'detail', '[]'::jsonb) from idag26),
  (select array['i-ask_' || d || '-fjell-b'] from idag26)
);
reset role;
select test.logout();

select test.ok((select count(*) from public.payouts where family_id = 'f-26') = 3,
  'Alle tre godkjenningene ga hver sin utbetalingsrad, også ved id-kollisjon og tom id');
select test.ok((select sum(amount_kr) from public.payouts where family_id = 'f-26') = 75,
  'Summen av utbetalingene stemmer etter kollisjon og tom id');

-- push_outbox sletter varsler som har feilet fem ganger når lånet utløper.
insert into public.push_outbox (family_id, title, body, attempts, locked_until)
  values ('f-26', 'Feilet fem ganger', '', 5, now() - interval '1 second');
set role service_role;
select test.login(null, 'service_role');
select count(*) from public.push_take(100);
reset role;
select test.logout();
select test.ok(not exists (select 1 from public.push_outbox where title = 'Feilet fem ganger'),
  'Varsel som har nådd maks antall forsøk slettes');
