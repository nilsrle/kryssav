-- 1.59.0 → 1.62.0. Kjør som én transaksjon.
-- Omgang 2 av kodegjennomgangen: push_outbox lease/ack, unik case-insensitiv allowed_emails,
-- manglende FK-indekser, låsing og deterministisk sortering i child_action, atomisk utbetalings-id i
-- approve_week og riktig fane (penger) i betalingspåminnelser.
do $$
begin
  if (select version from public.schema_version where id for update) is distinct from '1.59.0' then
    raise exception 'Forventet databaseskjema 1.59.0 før 1.62.0';
  end if;
end $$;

alter table public.push_outbox add column if not exists locked_until timestamptz;
alter table public.push_outbox add column if not exists attempts int not null default 0;

delete from public.allowed_emails a
  using public.allowed_emails b
  where a.family_id = b.family_id
    and lower(a.email) = lower(b.email)
    and (
      (a.email <> lower(a.email) and b.email = lower(b.email))
      or ((a.email = lower(a.email)) = (b.email = lower(b.email)) and a.ctid > b.ctid)
    );
create unique index if not exists allowed_emails_family_lower_email on public.allowed_emails (family_id, lower(email));
create index if not exists allowed_emails_lower_email on public.allowed_emails (lower(email));
create index if not exists allowed_emails_child on public.allowed_emails (child_id);
create index if not exists chores_child on public.chores (child_id);
create index if not exists deleted_members_family on public.deleted_members (family_id);
create index if not exists duties_child on public.duties (child_id);
create index if not exists families_created_by on public.families (created_by);
create index if not exists join_codes_child on public.join_codes (child_id);
create index if not exists members_child on public.members (child_id);
create index if not exists pairings_child on public.pairings (child_id);
create index if not exists push_outbox_family on public.push_outbox (family_id);
create index if not exists push_outbox_user on public.push_outbox (user_id);
create index if not exists push_outbox_child on public.push_outbox (child_id);

-- For sendefunksjonen (service_role): låner inntil p_limit varsler fra køen i fem minutter og gir én rad
-- per telefon som skal ha dem. Varslene blir liggende til send-push bekrefter dem med push_ack, så en
-- nettverksfeil eller krasj ikke sletter varsler før de er levert. To kall samtidig får ikke det samme
-- varselet (skip locked). Varsler som er eldre enn ett døgn eller har feilet fem ganger, slettes uten å
-- sendes, og det samme gjelder telefoner til kontoer som ikke lenger er med i noen familie.
drop function if exists public.push_take(int);
create or replace function public.push_take(p_limit int default 200)
returns table (id bigint, endpoint text, p256dh text, auth text, title text, body text, tab text, family_id text)
language plpgsql
security definer
set search_path = public
as $$
declare
  leased bigint[];
begin
  delete from public.push_outbox o
    where o.created_at < now() - interval '1 day'
       or (o.attempts >= 5 and (o.locked_until is null or o.locked_until <= now()));
  delete from public.push_subscriptions s
    where s.created_at < now() - interval '1 day'
      and not exists (select 1 from public.members m where m.user_id = s.user_id);

  with picked as (
    update public.push_outbox o
    set locked_until = now() + interval '5 minutes',
        attempts = o.attempts + 1
    where o.id in (
      select q.id from public.push_outbox q
      where q.locked_until is null or q.locked_until <= now()
      order by q.id
      limit greatest(1, least(coalesce(p_limit, 200), 500))
      for update skip locked
    )
    returning o.id
  )
  select coalesce(array_agg(p.id), '{}') into leased from picked p;

  if cardinality(leased) = 0 then
    return;
  end if;

  -- Slett varsler som ikke lenger har noen mottakere med abonnement.
  delete from public.push_outbox t
  where t.id = any (leased)
    and not exists (
      select 1 from public.push_subscriptions s
      where (t.user_id is not null and s.user_id = t.user_id)
         or (t.family_id is not null and s.user_id in (
           select m.user_id from public.members m where m.family_id = t.family_id and m.role = 'parent'
         ))
         or (t.child_id is not null and s.user_id in (
           select m.user_id from public.members m where m.child_id = t.child_id and m.role = 'child'
         ))
    );

  return query
  select t.id, s.endpoint, s.p256dh, s.auth, t.title, t.body, t.tab, coalesce(t.family_id, c.family_id)
  from public.push_outbox t
  left join public.children c on c.id = t.child_id
  join public.push_subscriptions s
    on (t.user_id is not null and s.user_id = t.user_id)
    or (t.family_id is not null and s.user_id in (
      select m.user_id from public.members m where m.family_id = t.family_id and m.role = 'parent'
    ))
    or (t.child_id is not null and s.user_id in (
      select m.user_id from public.members m where m.child_id = t.child_id and m.role = 'child'
    ))
  where t.id = any (leased)
  order by t.id, s.endpoint;
end;
$$;

-- For sendefunksjonen (service_role): bekrefter leverte varsler og sletter dem fra køen (fra 1.62.0).
create or replace function public.push_ack(p_ids bigint[])
returns int
language sql
security definer
set search_path = public
as $$
  with done as (
    delete from public.push_outbox where id = any (coalesce(p_ids, '{}'))
    returning 1
  )
  select count(*)::int from done
$$;


create or replace function public.queue_reminders(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  fam text;
  kid text;
  ids text[];
  day date;
  oslo date := (now() at time zone 'Europe/Oslo')::date;
  marked int;
  children_queued int := 0;
  payers_queued int := 0;
begin
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'påminnelsene må være en liste';
  end if;
  if jsonb_array_length(p_items) > 1000 then
    raise exception 'for mange påminnelser i ett kall';
  end if;
  for item in select value from jsonb_array_elements(p_items) loop
    continue when jsonb_typeof(item) is distinct from 'object';
    fam := item ->> 'family_id';
    continue when coalesce(btrim(item ->> 'title'), '') = '';
    continue when not exists (select 1 from public.families f where f.id = fam and f.deleted_at is null);
    if item ->> 'kind' = 'child' then
      kid := item ->> 'child_id';
      continue when coalesce(item ->> 'day', '') !~ '^\d{4}-\d{2}-\d{2}$';
      day := (item ->> 'day')::date;
      -- Jobben regner ut dagen. Den kan starte rett før midnatt og komme hit rett etter.
      continue when day not between oslo - 1 and oslo;
      continue when not exists (select 1 from public.children c where c.id = kid and c.family_id = fam);
      continue when not exists (
        select 1 from public.push_subscriptions s
        join public.members m on m.user_id = s.user_id
        where m.child_id = kid and m.role = 'child'
      );
      insert into public.reminder_log (family_id, child_id, day) values (fam, kid, day)
        on conflict do nothing;
      get diagnostics marked = row_count;
      continue when marked = 0;
      perform public.queue_child_push(kid, item ->> 'title', item ->> 'body', 'oppgaver');
      children_queued := children_queued + 1;
    elsif item ->> 'kind' = 'payer' then
      continue when jsonb_typeof(item -> 'payout_ids') is distinct from 'array';
      ids := array(select jsonb_array_elements_text(item -> 'payout_ids'));
      continue when not exists (
        select 1 from public.push_subscriptions s
        join public.members m on m.user_id = s.user_id
        where m.family_id = fam and m.role = 'parent'
      );
      insert into public.pay_reminders (payout_id, family_id)
        select p.id, p.family_id from public.payouts p
        where p.id = any (ids) and p.family_id = fam and not p.paid
        on conflict do nothing;
      get diagnostics marked = row_count;
      continue when marked = 0;
      perform public.queue_parent_push(fam, item ->> 'title', item ->> 'body', 'penger');
      payers_queued := payers_queued + 1;
    end if;
  end loop;
  return jsonb_build_object('children', children_queued, 'payers', payers_queued);
end;
$$;

create or replace function public.child_action(action text, payload jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  -- Barnet i payload.child_id, eller barnet kontoen er i én familie.
  me text := public.my_child(payload->>'child_id');
  instance public.chore_instances%rowtype;
  period public.periods%rowtype;
  chore public.chores%rowtype;
  neighbor public.chore_instances%rowtype;
  group_name text;
  group_pick int;
  picked int;
  criterion text;
  done_list jsonb;
  all_done boolean;
  mission public.missions%rowtype;
  m_title text;
  m_problem text;
  m_solution text;
  m_price int;
  g_title text;
  g_target int;
  n_name text;
  n_count int;
  clothes jsonb;
  required_weeks int;
begin
  if me is null then
    if not exists (select 1 from public.members where user_id = auth.uid() and role = 'child') then
      raise exception 'bare barnet kan gjøre dette';
    end if;
    if nullif(payload->>'child_id', '') is null
      and exists (select 1 from public.members where user_id = auth.uid() and role = 'child' and child_id is null) then
      raise exception 'kontoen er ikke koblet til et barn. En forelder må velge barnet under Mer → Kontoer.';
    end if;
    raise exception 'velg hvilket barn du er';
  end if;
  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  if action = 'maintain' then
    return;
  elsif action = 'set_bird_goal' then
    if not (payload ? 'goal') or (payload->>'goal' is not null and
      payload->>'goal' not in ('bow','beanie','scarf','crown','stars','shades','phones','cape','detective')) then
      raise exception 'velg et gyldig plaggmål';
    end if;
    update public.children set bird_goal = payload->>'goal' where id = me;
  elsif action in ('set_bird', 'set_wardrobe') then
    if action = 'set_wardrobe' then
      clothes := nullif(payload->'clothes', 'null'::jsonb);
      if not (payload ? 'clothes') or (clothes is not null and (
        jsonb_typeof(clothes) <> 'object'
        or coalesce(clothes->>'head','?') not in ('','cap','beanie','crown','royal','detective','phones','santa')
        or coalesce(clothes->>'neck','?') not in ('','bandana','scarf','cape','holly')
        or coalesce(clothes->>'tail','?') not in ('','bow')
        or coalesce(clothes->>'effect','?') not in ('','stars','shades','snow')
        or clothes - array['head','neck','tail','effect'] <> '{}'::jsonb
      )) then
        raise exception 'ukjent plagg eller kategori';
      end if;
      -- Teller forekomster, også når flere utbetalinger gjelder samme uke.
      if clothes->>'head' = 'detective' and not exists (
        select 1 from public.chore_instances i
        where i.child_id = me and i.status = 'approved' and i.mission_id is not null
      ) then
        raise exception 'få en egen ekstraoppgave godkjent først';
      end if;
      if clothes is not null and (
        select count(*) from public.chore_instances i where i.child_id = me and i.status = 'approved'
      ) < greatest(
        case when clothes->>'effect' = 'shades' then 25 else 0 end,
        case when clothes->>'head' = 'phones' then 50 else 0 end,
        case when clothes->>'neck' = 'cape' then 100 else 0 end
      ) then
        raise exception 'du trenger flere godkjente oppgaver for å bruke dette plagget';
      end if;
      required_weeks := greatest(
        case clothes->>'head' when 'beanie' then 3 when 'crown' then 10 when 'royal' then 10 else 0 end,
        case when clothes->>'neck' = 'scarf' then 6 else 0 end,
        case when clothes->>'tail' = 'bow' then 1 else 0 end,
        case when clothes->>'effect' = 'stars' then 15 else 0 end);
    else
      if payload ? 'personality' and coalesce(payload->>'personality','') not in ('calm','silly','cool','energetic','silent') then
        raise exception 'velg en personlighet for fuglen';
      end if;
      if jsonb_typeof(payload->'name') is distinct from 'string'
        or char_length(btrim(payload->>'name')) > 24 or payload->>'name' ~ '[[:cntrl:]]'
        or jsonb_typeof(payload->'quiet') is distinct from 'boolean'
        or (payload ? 'outfit' and coalesce(payload->>'outfit','') not in ('auto','base','bow','beanie','scarf','crown','stars')) then
        raise exception 'sjekk navnet og antrekket';
      end if;
      required_weeks := case payload->>'outfit' when 'bow' then 1 when 'beanie' then 3
        when 'scarf' then 6 when 'crown' then 10 when 'stars' then 15 else 0 end;
    end if;
    -- Samme krav som periodQualifies. Bare opptjente antrekk kan velges.
    if required_weeks > 0 and (
      with own as (
        select * from public.chore_instances
        where child_id = me and status <> 'taken' and mission_id is null
      )
      select count(*) from public.periods p
      where p.child_id = me and not p.paused and p.start_date <= today
        and exists (select 1 from own i where i.origin_period_id = p.id)
        and not exists (select 1 from own i where i.origin_period_id = p.id
          and (i.status <> 'approved' or i.submitted_on is null or i.submitted_on > p.end_date))
        and not exists (
          select 1 from jsonb_array_elements_text(p.requirements->'fixedIds') f(id)
          where not exists (select 1 from public.chore_instances i
            where i.period_id = p.id and i.chore_id = f.id
              and (i.status = 'taken' or (i.status = 'approved' and i.submitted_on <= p.end_date))))
        and not exists (
          select 1 from jsonb_array_elements(p.requirements->'groups') g(item)
          where (select count(*) from own i where i.origin_period_id = p.id
            and i.choice_group = g.item->>'name') < (g.item->>'pick')::int)
    ) < required_weeks then
      raise exception 'velg et antrekk du har fått';
    end if;
    if action = 'set_wardrobe' then
      -- Favoritten kan bare settes til det samme validerte antrekket.
      if payload ? 'favorite' and (
        jsonb_typeof(payload->'favorite') <> 'boolean'
        or (payload->'favorite' = 'true'::jsonb and clothes is null)
      ) then
        raise exception 'velg et antrekk som favoritt';
      end if;
      update public.children set bird_wardrobe = clothes, bird_outfit = 'auto',
        bird_favorite = case payload->'favorite'
          when 'true'::jsonb then clothes
          when 'false'::jsonb then null
          else bird_favorite end
        where id = me;
    else
      -- Eldre apper sender også outfit ved navneendring. Behold en egen kombinasjon.
      update public.children set bird_name = btrim(payload->>'name'),
        bird_personality = coalesce(payload->>'personality', bird_personality),
        bird_outfit = coalesce(payload->>'outfit', bird_outfit), bird_quiet = (payload->>'quiet')::boolean
        where id = me;
    end if;
  elsif action in ('set_checked', 'set_criterion') then
    select * into instance from public.chore_instances where id = payload->>'instance_id' and child_id = me;
    if instance.id is not null and instance.shared then
      -- Lås alle kopiene i samme rekkefølge, så to søsken ikke tar samme oppgave samtidig.
      perform 1 from public.chore_instances
        where chore_id = instance.chore_id and shared and family_id = instance.family_id
        order by id for update;
    end if;
    -- Les siste sjekkliste under lås også når to enheter bruker samme barnekonto.
    if instance.id is not null then
      select * into instance from public.chore_instances
        where id = payload->>'instance_id' and child_id = me for update;
    end if;
    if instance.status = 'taken' then
      raise exception 'et søsken har allerede tatt denne oppgaven';
    end if;
    if instance.id is null or instance.status <> 'open' then
      raise exception 'oppgaven kan ikke endres';
    end if;
    select * into period from public.periods where id = instance.period_id;
    if period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    if action = 'set_checked' then
      if coalesce((payload->>'checked')::boolean, false) then
        perform public.apply_checked(instance.id, true, instance.done_criteria, today);
      else
        perform public.apply_checked(instance.id, false, '[]'::jsonb, today);
      end if;
      return;
    end if;
    criterion := payload->>'criterion';
    if not (instance.done_criteria ? criterion) then
      raise exception 'punktet finnes ikke';
    end if;
    if coalesce((payload->>'done')::boolean, false) then
      select coalesce(jsonb_agg(distinct value), '[]'::jsonb) into done_list
      from jsonb_array_elements_text(instance.criteria_done || jsonb_build_array(criterion));
    else
      select coalesce(jsonb_agg(value), '[]'::jsonb) into done_list
      from jsonb_array_elements_text(instance.criteria_done) value
      where value <> criterion;
    end if;
    all_done := not exists (
      select 1 from jsonb_array_elements_text(instance.done_criteria) needed
      where not (done_list ? needed)
    );
    if all_done = instance.checked then
      update public.chore_instances set criteria_done = done_list where id = instance.id;
    else
      perform public.apply_checked(instance.id, all_done, done_list, today);
    end if;
  elsif action = 'move' then
    select * into instance from public.chore_instances
      where id = payload->>'instance_id' and child_id = me and status = 'open';
    if instance.id is null then
      raise exception 'oppgaven kan ikke flyttes';
    end if;
    -- Lås alle åpne oppgaver i uken i fast rekkefølge, og normaliser like sort_order ved flytting.
    perform 1 from public.chore_instances
      where period_id = instance.period_id and status = 'open'
      order by id for update;
    select * into instance from public.chore_instances
      where id = payload->>'instance_id' and child_id = me and status = 'open';
    if instance.id is null then
      raise exception 'oppgaven kan ikke flyttes';
    end if;
    with ordered as (
      select id, (row_number() over (order by sort_order asc, id asc) - 1)::int as pos
      from public.chore_instances
      where period_id = instance.period_id and status = 'open'
    ),
    target as (
      select a.id as cur_id, a.pos as cur_pos, b.id as nbr_id, b.pos as nbr_pos
      from ordered a
      join ordered b on b.pos = a.pos + case
        when (payload->>'direction')::int < 0 then -1
        when (payload->>'direction')::int > 0 then 1
        else 0
      end
      where a.id = instance.id
        and a.id <> b.id
    ),
    next_order as (
      select o.id,
        case
          when o.id = t.cur_id then t.nbr_pos
          when o.id = t.nbr_id then t.cur_pos
          else o.pos
        end as new_pos
      from ordered o
      join target t on true
    )
    update public.chore_instances i
      set sort_order = n.new_pos
      from next_order n
      where i.id = n.id and i.sort_order is distinct from n.new_pos;
  elsif action = 'pick' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    select * into chore from public.chores
      where id = payload->>'chore_id' and active and child_id = me;
    if period.id is null or chore.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    if period.paused then
      raise exception 'uken er på pause';
    end if;
    group_name := nullif(btrim(chore.choice_group), '');
    if chore.eget_omrade or group_name is null then
      raise exception 'oppgaven er ikke et valg';
    end if;
    select least(coalesce(min(choice_pick), 1), count(*)::int) into group_pick
    from public.chores
    where active and child_id = me and not eget_omrade and btrim(choice_group) = group_name;
    select count(*) into picked from public.chore_instances
      where period_id = period.id and choice_group = group_name and status <> 'missed';
    if picked >= group_pick then
      raise exception 'du kan ikke velge flere';
    end if;
    if exists (select 1 from public.chore_instances where period_id = period.id and chore_id = chore.id) then
      raise exception 'den er allerede valgt';
    end if;
    insert into public.chore_instances (
      id, period_id, child_id, chore_id, origin_period_id, shared, title, amount_kr, done_criteria, criteria_done,
      instructions, instruction_image, eget_omrade, choice_group, sort_order, status, checked
    ) values (
      'i-' || period.id || '-' || chore.id, period.id, me, chore.id, period.id, false, chore.title, chore.amount_kr,
      chore.done_criteria, '[]'::jsonb, chore.instructions, null, false, group_name,
      chore.position, 'open', false
    );
    update public.periods
      set picks = jsonb_set(
        coalesce(picks, '{}'::jsonb),
        array[group_name],
        coalesce(picks->group_name, '[]'::jsonb) || to_jsonb(chore.id),
        true
      )
      where id = period.id;
  elsif action = 'unpick' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    if period.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken er ikke åpen';
    end if;
    delete from public.chore_instances
      where period_id = period.id
        and child_id = me
        and chore_id = payload->>'chore_id'
        and status = 'open'
        and checked = false
        and choice_group is not null;
    if not found then
      raise exception 'oppgaven kan ikke velges bort';
    end if;
    update public.periods p
      set picks = (
        select coalesce(jsonb_object_agg(key, value), '{}'::jsonb)
        from (
          select key, jsonb_agg(item) as value
          from jsonb_each(coalesce(p.picks, '{}'::jsonb)) groups(key, arr)
          cross join lateral jsonb_array_elements(groups.arr) item
          where item <> to_jsonb(payload->>'chore_id')
          group by key
        ) cleaned
      )
      where p.id = period.id and p.child_id = me;
  elsif action = 'submit_week' then
    select * into period from public.periods where id = payload->>'period_id' and child_id = me for update;
    if period.id is null or period.closed or today < period.start_date or today > period.end_date then
      raise exception 'uken kan ikke sendes inn';
    end if;
    if not exists (
      select 1 from public.chore_instances
      where period_id = period.id and status = 'open' and checked
    ) then
      raise exception 'huk av det du har gjort først';
    end if;
    if exists (
      select 1
      from public.chore_instances i
      cross join lateral jsonb_array_elements_text(i.done_criteria) needed
      where i.period_id = period.id and i.status = 'open' and i.checked
        and not (i.criteria_done ? needed)
    ) then
      raise exception 'sjekk alle punktene først';
    end if;
    update public.chore_instances
      set status = 'pending', submitted_on = today, review_note = null
      where period_id = period.id and status = 'open' and checked;
    update public.chore_instances
      set status = 'missed', checked = false, criteria_done = '[]'::jsonb
      where period_id = period.id and status = 'open';
    update public.periods
      set closed = true, requirements_frozen = true
      where id = period.id;
    -- Varsel til de voksne (fra 1.30.0). En takk eller en beskjed sendes aldri i et varsel.
    select name into n_name from public.children where id = me;
    select count(*) into n_count from public.chore_instances where period_id = period.id and status = 'pending';
    perform public.queue_parent_push(period.family_id, n_name || ' har sendt inn uken',
      n_count || case when n_count = 1 then ' oppgave venter' else ' oppgaver venter' end || ' på godkjenning.',
      'godkjenning');
  elsif action = 'set_duty' then
    if not exists (
      select 1 from public.duties
      where id = payload->>'duty_id' and active and (child_id is null or child_id = me)
        and family_id = public.child_family(me)
    ) then
      raise exception 'plikten finnes ikke';
    end if;
    if coalesce((payload->>'done')::boolean, false) then
      insert into public.duty_checks (id, duty_id, child_id, day, done)
      values (payload->>'duty_id' || '|' || me || '|' || today::text, payload->>'duty_id', me, today, true)
      on conflict (id) do update set done = true;
    else
      delete from public.duty_checks
        where duty_id = payload->>'duty_id' and child_id = me and day = today;
    end if;
  elsif action = 'propose_mission' then
    m_title := btrim(coalesce(payload->>'title', ''));
    m_problem := btrim(coalesce(payload->>'problem', ''));
    m_solution := btrim(coalesce(payload->>'solution', ''));
    if m_title = '' then
      raise exception 'skriv hva du vil fikse';
    end if;
    if char_length(m_title) > 80 then
      raise exception 'navnet kan ha 80 tegn';
    end if;
    if m_solution = '' then
      raise exception 'skriv hvordan du vil løse det';
    end if;
    if char_length(m_problem) > 500 or char_length(m_solution) > 500 then
      raise exception 'problemet og løsningen kan ha 500 tegn hver';
    end if;
    if coalesce(payload->>'price_kr', '') !~ '^[0-9]{1,5}$' then
      raise exception 'skriv prisen som et helt tall, for eksempel 50';
    end if;
    m_price := (payload->>'price_kr')::int;
    if m_price < 1 or m_price > 10000 then
      raise exception 'skriv prisen som et helt tall, for eksempel 50';
    end if;
    -- Lås barnet, så to anbud samtidig ikke går forbi grensen.
    perform 1 from public.children where id = me for update;
    if (select count(*) from public.missions where child_id = me and status in ('proposed', 'countered')) >= 5 then
      raise exception 'du har allerede 5 forslag som venter på svar';
    end if;
    -- Mot misbruk: et barn som trekker og sender på nytt, kan ikke fylle databasen.
    if (select count(*) from public.missions where child_id = me and created_at > now() - interval '1 day') >= 20 then
      raise exception 'du har sendt 20 forslag det siste døgnet. Prøv igjen i morgen';
    end if;
    insert into public.missions (id, child_id, title, problem, solution, price_kr)
    values ('m-' || replace(gen_random_uuid()::text, '-', ''), me, m_title, m_problem, m_solution, m_price);
    select name into n_name from public.children where id = me;
    perform public.queue_parent_push(public.child_family(me), 'Nytt anbud fra ' || n_name,
      m_title || ': ' || public.push_kr(m_price) || '. Svar under Godkjenn.', 'godkjenning');
  elsif action = 'withdraw_mission' then
    update public.missions
      set status = 'withdrawn', decided_at = now()
      where id = payload->>'mission_id' and child_id = me and status in ('proposed', 'countered');
    if not found then
      raise exception 'forslaget kan ikke trekkes tilbake';
    end if;
  elsif action = 'answer_offer' then
    select * into mission from public.missions
      where id = payload->>'mission_id' and child_id = me and status = 'countered'
      for update;
    if mission.id is null then
      raise exception 'det er ingen ny pris å svare på';
    end if;
    if coalesce((payload->>'accept')::boolean, false) then
      update public.missions
        set status = 'accepted', amount_kr = offer_kr, decided_at = now()
        where id = mission.id;
      select * into period from public.periods
        where child_id = me and start_date <= today and end_date >= today and not closed and not paused;
      if period.id is not null then
        perform public.place_missions(me, period.id);
      end if;
    else
      update public.missions set status = 'withdrawn', decided_at = now() where id = mission.id;
    end if;
    select name into n_name from public.children where id = me;
    if coalesce((payload->>'accept')::boolean, false) then
      perform public.queue_parent_push(public.child_family(me), n_name || ' sa ja til motbudet',
        mission.title || ': ' || public.push_kr(mission.offer_kr) || '.', 'godkjenning');
    else
      perform public.queue_parent_push(public.child_family(me), n_name || ' sa nei takk til motbudet',
        mission.title || '. Anbudet er trukket.', 'godkjenning');
    end if;
  elsif action = 'set_goal' then
    -- Lager et sparemål, eller endrer navnet og beløpet på målet barnet har. started_at endres ikke.
    g_title := btrim(coalesce(payload->>'title', ''));
    if g_title = '' then
      raise exception 'skriv hva du sparer til';
    end if;
    if char_length(g_title) > 40 then
      raise exception 'navnet på målet kan ha 40 tegn';
    end if;
    if coalesce(payload->>'target_kr', '') !~ '^[0-9]{1,6}$' then
      raise exception 'skriv beløpet som et helt tall fra 1 til 50 000, for eksempel 500';
    end if;
    g_target := (payload->>'target_kr')::int;
    if g_target < 1 or g_target > 50000 then
      raise exception 'skriv beløpet som et helt tall fra 1 til 50 000, for eksempel 500';
    end if;
    -- Lås barnet, så to forsøk samtidig ikke lager to mål.
    perform 1 from public.children where id = me for update;
    update public.goals set title = g_title, target_kr = g_target where child_id = me and ended_at is null;
    if not found then
      -- Mot misbruk: et nytt mål i ett kan ikke fylle databasen.
      if (select count(*) from public.goals where child_id = me and started_at > now() - interval '1 day') >= 20 then
        raise exception 'du har laget 20 sparemål det siste døgnet. Prøv igjen i morgen';
      end if;
      insert into public.goals (id, family_id, child_id, title, target_kr)
        select 'g-' || replace(gen_random_uuid()::text, '-', ''), c.family_id, me, g_title, g_target
        from public.children c where c.id = me;
    end if;
  elsif action = 'end_goal' then
    update public.goals set ended_at = now() where child_id = me and ended_at is null;
    if not found then
      raise exception 'du har ikke noe sparemål';
    end if;
  else
    raise exception 'ukjent handling';
  end if;
end;
$$;

create or replace function public.approve_week(p_payout jsonb, p_ids text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  per public.periods%rowtype;
  kid public.children%rowtype;
  waiting text[];
  wanted text[];
  chore_sum int;
  approved_count int;
  bonus int := 0;
  who text := p_payout->>'payer';
  note text := nullif(btrim(coalesce(p_payout->>'thanks', '')), '');
  lines jsonb := p_payout->'detail';
  pay_id text;
  prefix text;
  changed int;
begin
  select * into per from public.periods where id = p_payout->>'period_id' for update;
  if not found or not public.is_parent(per.family_id) then
    raise exception 'bare en forelder kan godkjenne uken';
  end if;

  select coalesce(array_agg(id order by id), '{}'), coalesce(sum(amount_kr), 0)::int into waiting, chore_sum
    from public.chore_instances where period_id = per.id and status = 'pending';
  if cardinality(waiting) = 0 then
    raise exception 'ingenting venter';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into wanted from unnest(coalesce(p_ids, '{}')) x;
  if waiting is distinct from wanted then
    raise exception 'uken er endret siden du åpnet den. Se over og godkjenn på nytt';
  end if;

  -- Samme lås som send_back: uken over. Ble en oppgave endret etter at listen ble lest, stopper
  -- godkjenningen i stedet for å godkjenne noe som ikke venter lenger (FUGL-02).
  perform set_config('fugl.review', per.id, true);
  update public.chore_instances set status = 'approved', review_note = null
    where id = any(waiting) and status = 'pending';
  get diagnostics changed = row_count;
  if changed <> cardinality(waiting) then
    raise exception 'uken er endret siden du åpnet den. Se over og godkjenn på nytt';
  end if;
  perform set_config('fugl.review', '', true);

  -- Bonusen gis én gang per uke, når nok oppgaver er godkjent (bonusFor).
  select count(*) into approved_count from public.chore_instances where period_id = per.id and status = 'approved';
  -- Låst, så betaleren ikke byttes mens godkjenningen lagres.
  select * into kid from public.children where id = per.child_id for share;
  if not per.bonus_awarded and kid.bonus_chores > 0 and kid.bonus_amount > 0 and approved_count >= kid.bonus_chores then
    bonus := kid.bonus_amount;
  end if;
  if (p_payout->>'chore_kr') is distinct from chore_sum::text
    or (p_payout->>'bonus_kr') is distinct from bonus::text
    or (p_payout->>'amount_kr') is distinct from (chore_sum + bonus)::text then
    raise exception 'beløpet er endret siden du åpnet uken. Se over og godkjenn på nytt';
  end if;
  if exists (select 1 from public.adults where family_id = per.family_id)
    and not exists (select 1 from public.adults where family_id = per.family_id and id = who) then
    raise exception 'den som skal betale, finnes ikke i familien';
  end if;
  -- Har en annen forelder byttet betaler imens, er skjermen gammel. Ellers fikk den gamle betaleren
  -- utbetalingen og påminnelsen (PAY-01).
  if who is distinct from public.payer_for(per, kid) then
    raise exception 'den som skal betale, er endret siden du åpnet uken. Se over og godkjenn på nytt';
  end if;
  if jsonb_typeof(lines) is distinct from 'array' then
    lines := '[]'::jsonb;
  end if;

  update public.periods
    set bonus_awarded = bonus_awarded or bonus > 0, feedback = null
    where id = per.id;

  -- Unngå at kollisjon på id sletter utbetalingen i stillhet (fra 1.62.0). Mangler id, lages den her.
  -- Finnes en gyldig id fra før i samme uke, legges det på et unikt suffiks. Ugyldig id avvises fortsatt
  -- av guard_family, og uten on conflict do nothing rulles hele godkjenningen tilbake hvis innsetting feiler.
  prefix := 'pay-' || per.id || '-';
  pay_id := nullif(btrim(coalesce(p_payout->>'id', '')), '');
  if pay_id is null then
    pay_id := prefix || substr(md5(gen_random_uuid()::text), 1, 8);
  elsif left(pay_id, char_length(prefix)) = prefix
    and exists (select 1 from public.payouts where id = pay_id) then
    pay_id := prefix || substr(md5(gen_random_uuid()::text), 1, 8);
  end if;

  insert into public.payouts (
    id, family_id, period_id, child_id, amount_kr, bonus_kr, chore_kr, payer, detail, paid, paid_at, created_at, thanks
  ) values (
    pay_id, per.family_id, per.id, per.child_id, chore_sum + bonus, bonus, chore_sum, who, lines,
    false, null, now(), left(note, 200)
  );
  -- Varsel til barnet (fra 1.31.0). Takken står aldri i varselet, bare at den finnes. Barnet ser den i appen.
  perform public.queue_child_push(per.child_id, 'Uken er godkjent',
    'Så fint! Du fikk ' || public.push_kr(chore_sum + bonus) || '.'
      || case when note is not null then ' Åpne appen, du har fått en hilsen.' else '' end,
    'oppgaver');
end;
$$;

revoke execute on function public.push_take(int) from public, anon, authenticated;
revoke execute on function public.push_ack(bigint[]) from public, anon, authenticated;
grant execute on function public.push_take(int) to service_role;
grant execute on function public.push_ack(bigint[]) to service_role;

-- Til slutt: versjonen. Den settes bare når resten av filen har gått gjennom.
insert into public.schema_version (id, version)
  values (true, '1.62.0')
  on conflict (id) do update set version = excluded.version, updated_at = now();
