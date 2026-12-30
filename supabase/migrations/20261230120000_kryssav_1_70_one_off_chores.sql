-- KryssAv 1.70.0: engangsoppgaver fra foreldre («Ekstrajobb denne uken»).
-- Ny kolonne one_off på chore_instances, RPC-er add_one_off_chore og delete_one_off_chore,
-- og oppdatering av guard_instance, maintain_periods, child_action og week_tasks.

alter table public.chore_instances add column if not exists one_off boolean not null default false;

create or replace function public.guard_instance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chore public.chores%rowtype;
begin
  if current_setting('fugl.trusted', true) = '1' or auth.uid() is null then
    return new;
  end if;
  if public.is_parent(new.family_id) then
    -- FUGL-02: Bare approve_week godkjenner, og send_back sender tilbake. De setter fugl.review til uken.
    -- Den vanlige lagringen fra en gammel skjerm kan ikke endre en oppgave som er godkjent eller ikke
    -- gjort, og kan ikke godkjenne selv. Da ville oppgaven og utbetalingen sagt hver sin ting.
    if coalesce(current_setting('fugl.review', true), '') = new.period_id then
      return new;
    end if;
    if tg_op = 'INSERT' then
      if new.status = 'approved' then
        raise exception 'bare «Godkjenn» i appen kan godkjenne en oppgave';
      end if;
      return new;
    end if;
    if old.status = 'approved' and (new.status is distinct from old.status
        or new.amount_kr is distinct from old.amount_kr or new.period_id is distinct from old.period_id) then
      raise exception 'oppgaven er allerede godkjent. Last inn siden på nytt';
    end if;
    if new.status = 'approved' and old.status is distinct from 'approved' then
      raise exception 'bare «Godkjenn» i appen kan godkjenne en oppgave. Last inn siden på nytt';
    end if;
    if old.status = 'missed' and new.status is distinct from old.status then
      raise exception 'oppgaven er avsluttet. Last inn siden på nytt';
    end if;
    return new;
  end if;
  if not public.sees_child(new.child_id) then
    raise exception 'ikke medlem';
  end if;
  if tg_op = 'INSERT' then
    raise exception 'bruk handlingene i appen';
  end if;
  if old.status = 'approved' or new.status = 'approved' or old.status = 'missed' then
    raise exception 'denne oppgaven kan ikke endres';
  end if;
  if old.status = 'pending' and new.status is distinct from 'pending' then
    raise exception 'bare en forelder kan sende tilbake';
  end if;
  new.amount_kr := old.amount_kr;
  new.title := old.title;
  new.origin_period_id := old.origin_period_id;
  new.chore_id := old.chore_id;
  new.mission_id := old.mission_id;
  new.period_id := old.period_id;
  new.done_criteria := old.done_criteria;
  new.instructions := old.instructions;
  new.instruction_image := old.instruction_image;
  new.eget_omrade := old.eget_omrade;
  new.choice_group := old.choice_group;
  new.one_off := old.one_off;
  if new.status = 'pending' and old.status is distinct from 'pending' then
    if exists (
      select 1 from jsonb_array_elements_text(new.done_criteria) needed
      where not (new.criteria_done ? needed)
    ) then
      raise exception 'sjekk alle punktene';
    end if;
    new.submitted_on := (now() at time zone 'Europe/Oslo')::date;
  else
    new.submitted_on := old.submitted_on;
  end if;
  return new;
end;
$$;

create or replace function public.maintain_periods()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  kid public.children%rowtype;
  today date := (now() at time zone 'Europe/Oslo')::date;
  days int;
  idx int;
  pos int;
  period_start date;
  period_end date;
  period_key text;
  fixed_ids jsonb;
  group_json jsonb;
  is_paused boolean;
begin
  -- Uten bruker er det bare service-nøkkelen (påminnelsen) og SQL Editor (ingen JWT) som slipper til.
  if auth.uid() is null then
    if coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '') not in ('', 'service_role') then
      raise exception 'ikke innlogget';
    end if;
  elsif not exists (select 1 from public.members where user_id = auth.uid()) then
    raise exception 'ikke medlem';
  end if;
  perform set_config('fugl.trusted', '1', true);

  -- En innlogget bruker vedlikeholder bare sine egne familier. Service-nøkkelen og SQL Editor tar alle.
  -- Har familien slått på auto_submit, sendes det som er huket av og har alle punktene sjekket, inn
  -- som om barnet trykket på ukens siste dag. Resten blir «Ikke gjort». forfeitOpen i js/logic.js
  -- gjør det samme. Endres regelen, må begge endres.
  update public.chore_instances i
    set status = 'pending', submitted_on = p.end_date, review_note = null
    from public.periods p
    join public.families f on f.id = p.family_id
    where i.period_id = p.id and i.status = 'open' and i.checked and p.end_date < today and f.auto_submit
      and not exists (
        select 1 from jsonb_array_elements_text(i.done_criteria) needed
        where not (i.criteria_done ? needed)
      )
      and (auth.uid() is null or public.is_member(p.family_id));
  update public.chore_instances i
    set status = 'missed', checked = false, criteria_done = '[]'::jsonb
    from public.periods p
    where i.period_id = p.id and i.status = 'open' and p.end_date < today
      and (auth.uid() is null or public.is_member(p.family_id));
  update public.periods
    set closed = true, requirements_frozen = true
    where end_date < today and closed = false
      and (auth.uid() is null or public.is_member(family_id));

  for kid in
    select * from public.children
    where auth.uid() is null or public.is_member(family_id)
    order by family_id, position, id
  loop
    if today < kid.anchor_date then
      continue;
    end if;
    days := today - kid.anchor_date;
    idx := days / kid.cycle_days;
    pos := days % kid.cycle_days;
    if pos > kid.stay_days then
      continue;
    end if;
    period_start := kid.anchor_date + (idx * kid.cycle_days);
    period_end := period_start + kid.stay_days;
    period_key := kid.id || '_' || period_start::text;
    -- Samme regel som pausedOn i js/logic.js (F-01).
    is_paused := kid.pause_from is not null and period_start between kid.pause_from and kid.pause_until;

    insert into public.periods (id, child_id, start_date, end_date, period_index, paused)
    values (period_key, kid.id, period_start, period_end, idx, is_paused)
    on conflict (id) do nothing;

    -- Pausen følger barnet mens uken pågår. Bare når den er endret, som kravene under (LIVE-01).
    update public.periods set paused = is_paused
      where id = period_key and not closed and paused is distinct from is_paused;

    if is_paused then
      -- Som pauseWeek i js/logic.js: ingen krav, ingen nye oppgaver og ingen ekstra oppgaver. Det barnet
      -- ikke har huket av, fjernes, og det samme gjør felles oppgaver et søsken har tatt. Det barnet har
      -- huket av, sendt inn eller fått godkjent, blir, og det gjør også ekstra oppgaver som alt ligger i
      -- uken. Tas pausen bort mens uken pågår, lages oppgavene igjen under.
      if exists (select 1 from public.periods where id = period_key and not closed) then
        update public.periods
          set requirements = '{"fixedIds":[],"groups":[]}'::jsonb
          where id = period_key and not requirements_frozen and not closed
            and requirements is distinct from '{"fixedIds":[],"groups":[]}'::jsonb;
        delete from public.chore_instances
          where period_id = period_key and mission_id is null and not one_off
            and ((status = 'open' and not checked) or status = 'taken');
      end if;
      continue;
    end if;

    if exists (select 1 from public.periods where id = period_key and not closed) then
      perform public.place_missions(kid.id, period_key);
    end if;

    if exists (select 1 from public.periods where id = period_key and (closed or requirements_frozen)) then
      continue;
    end if;

    -- Felles oppgaver er bare barnets egen families.
    select coalesce(jsonb_agg(id order by position), '[]'::jsonb) into fixed_ids
    from public.chores
    where active and family_id = kid.family_id and (child_id is null or child_id = kid.id)
      and (eget_omrade or nullif(btrim(choice_group), '') is null);

    select coalesce(jsonb_agg(jsonb_build_object('name', choice_group, 'pick', least(coalesce(pick, 1), chores))), '[]'::jsonb)
      into group_json
    from (
      select choice_group,
             min(choice_pick) as pick,
             count(*) as chores
      from public.chores
      where active and family_id = kid.family_id and (child_id is null or child_id = kid.id)
        and not eget_omrade and nullif(btrim(choice_group), '') is not null
      group by choice_group
    ) grouped;

    -- Bare når noe er endret. En oppdatering uten endring gir likevel en hendelse i sanntid, og barnets
    -- app lastet da familien på nytt, kjørte vedlikeholdet igjen og fikk en ny hendelse, i det uendelige
    -- (fra 1.19.0, LIVE-01).
    update public.periods
      set requirements = jsonb_build_object('fixedIds', fixed_ids, 'groups', group_json),
          menu_created = true
      where id = period_key and not requirements_frozen and not closed
        and (requirements is distinct from jsonb_build_object('fixedIds', fixed_ids, 'groups', group_json)
          or menu_created is distinct from true);

    insert into public.chore_instances (
      id, period_id, child_id, chore_id, origin_period_id, shared, taken_by, title, amount_kr,
      done_criteria, criteria_done, instructions, instruction_image, eget_omrade, choice_group,
      sort_order, status, checked
    )
    select
      'i-' || period_key || '-' || c.id,
      period_key, kid.id, c.id, period_key, c.child_id is null, claim.claimer, c.title, c.amount_kr,
      c.done_criteria, '[]'::jsonb, c.instructions, null, c.eget_omrade, null,
      c.position, case when claim.claimer is null then 'open' else 'taken' end, false
    from public.chores c
    cross join lateral (
      select case when c.child_id is null
        then public.shared_claimer(c.id, kid.id, period_start, period_end)
      end as claimer
    ) claim
    where c.active and c.family_id = kid.family_id and (c.child_id is null or c.child_id = kid.id)
      and (c.eget_omrade or nullif(btrim(c.choice_group), '') is null)
      and not exists (
        select 1 from public.chore_instances i
        where i.period_id = period_key and i.chore_id = c.id
      );
  end loop;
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
  n_open int;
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
        where child_id = me and status <> 'taken' and mission_id is null and not one_off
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
    -- Løpende godkjenning (1.69.0): uken forblir åpen til siste dag, så barnet kan sende inn underveis.
    -- Varsel til de voksne (fra 1.30.0). En takk eller en beskjed sendes aldri i et varsel.
    select name into n_name from public.children where id = me;
    select count(*) into n_count from public.chore_instances where period_id = period.id and status = 'pending';
    select count(*) into n_open from public.chore_instances where period_id = period.id and status = 'open';
    if exists (
      select 1 from public.chore_instances
      where period_id = period.id and mission_id is null and not one_off and status <> 'taken'
    ) and not exists (
      select 1 from public.chore_instances
      where period_id = period.id and status = 'open' and mission_id is null and not one_off
    ) and not exists (
      select 1 from jsonb_array_elements(coalesce(period.requirements->'groups', '[]'::jsonb)) g
      where jsonb_array_length(coalesce(period.picks->(g->>'name'), '[]'::jsonb)) < coalesce((g->>'pick')::int, 0)
    ) then
      update public.periods set requirements_frozen = true where id = period.id;
    end if;
    perform public.queue_parent_push(period.family_id,
      n_name || case when n_open > 0
        then ' har sendt inn ' || n_count || case when n_count = 1 then ' oppgave' else ' oppgaver' end
        else ' har sendt inn uken' end,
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

create or replace function public.add_one_off_chore(
  p_family text,
  p_child text,
  p_title text,
  p_amount_kr int,
  p_instructions text default '',
  p_criteria jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  clean_title text := btrim(coalesce(p_title, ''));
  clean_instructions text := btrim(coalesce(p_instructions, ''));
  clean_criteria jsonb := '[]'::jsonb;
  target_child public.children%rowtype;
  per record;
  target_periods text[] := '{}';
  target_children text[] := '{}';
  target_count int := 0;
  is_shared boolean := false;
  new_chore_id text;
  i int;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan legge ut ekstrajobber';
  end if;
  if clean_title = '' then
    raise exception 'oppgaven trenger et navn';
  end if;
  if char_length(clean_title) > 80 then
    raise exception 'navnet kan ha 80 tegn';
  end if;
  if p_amount_kr is null or p_amount_kr < 0 or p_amount_kr > 10000 then
    raise exception 'skriv inn beløpet i hele kroner fra 0 til 10 000';
  end if;
  if char_length(clean_instructions) > 2000 then
    raise exception 'forklaringen kan ha 2000 tegn';
  end if;
  if p_criteria is not null and jsonb_typeof(p_criteria) <> 'array' then
    raise exception 'ugyldig sjekkliste';
  end if;
  if p_criteria is not null and jsonb_typeof(p_criteria) = 'array' then
    if exists (
      select 1 from jsonb_array_elements_text(p_criteria) v
      where char_length(btrim(v)) > 120
    ) then
      raise exception 'hvert punkt kan ha 120 tegn';
    end if;
    select coalesce(jsonb_agg(item), '[]'::jsonb) into clean_criteria
    from (
      select btrim(v) as item
      from jsonb_array_elements_text(p_criteria) with ordinality as t(v, ord)
      where btrim(v) <> ''
      order by ord
      limit 8
    ) cleaned;
  end if;

  if nullif(btrim(coalesce(p_child, '')), '') is not null then
    select * into target_child from public.children where id = p_child and family_id = p_family;
    if not found then
      raise exception 'fant ikke barnet';
    end if;
  end if;

  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  for per in
    select p.id as period_id, p.child_id
    from public.periods p
    join public.children c on c.id = p.child_id and c.family_id = p.family_id
    where p.family_id = p_family
      and (target_child.id is null or p.child_id = target_child.id)
      and p.start_date <= today and p.end_date >= today
      and not p.closed and not p.paused
    order by c.position, c.id
    for update of p
  loop
    target_periods := array_append(target_periods, per.period_id);
    target_children := array_append(target_children, per.child_id);
  end loop;

  target_count := coalesce(cardinality(target_periods), 0);
  if target_count = 0 then
    if target_child.id is not null then
      raise exception '% har ingen åpen uke akkurat nå', target_child.name;
    end if;
    raise exception 'ingen barn har åpen uke akkurat nå';
  end if;

  -- Mot misbruk: høyst 30 ekstrajobber per familie i åpne uker samtidig.
  if (
    select count(distinct i.chore_id)
    from public.chore_instances i
    join public.periods p on p.id = i.period_id
    where i.family_id = p_family and i.one_off and not p.closed and p.end_date >= today
  ) >= 30 then
    raise exception 'familien kan ha høyst 30 ekstrajobber i åpne uker samtidig';
  end if;

  is_shared := target_child.id is null and target_count > 1;
  new_chore_id := 'e-' || substr(md5(gen_random_uuid()::text), 1, 10);

  for i in 1..target_count loop
    insert into public.chore_instances (
      id, family_id, period_id, child_id, chore_id, mission_id, origin_period_id,
      shared, taken_by, title, amount_kr, done_criteria, criteria_done,
      instructions, instruction_image, eget_omrade, choice_group, one_off,
      sort_order, status, checked
    ) values (
      'i-' || target_periods[i] || '-' || new_chore_id,
      p_family, target_periods[i], target_children[i], new_chore_id, null, target_periods[i],
      is_shared, null, clean_title, p_amount_kr, clean_criteria, '[]'::jsonb,
      clean_instructions, null, false, null, true,
      1000, 'open', false
    );
    perform public.queue_child_push(
      target_children[i],
      case when is_shared then 'Ny felles ekstrajobb' else 'Ny ekstrajobb denne uken' end,
      clean_title || ': ' || public.push_kr(p_amount_kr) || '.'
        || case when is_shared then ' Førstemann tar den!' else ' Den ligger i listen din nå.' end,
      'oppgaver'
    );
  end loop;

  return jsonb_build_object('chore_id', new_chore_id, 'count', target_count, 'shared', is_shared);
end;
$$;

create or replace function public.delete_one_off_chore(p_family text, p_chore_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  total int;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan fjerne ekstrajobber';
  end if;
  if nullif(btrim(coalesce(p_chore_id, '')), '') is null then
    raise exception 'fant ikke ekstrajobben';
  end if;
  perform 1 from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id
    order by id
    for update;
  select count(*) into total from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id;
  if total = 0 then
    raise exception 'fant ikke ekstrajobben';
  end if;
  if exists (
    select 1 from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id
      and status in ('pending', 'approved')
  ) then
    raise exception 'ekstrajobben er allerede sendt inn eller godkjent';
  end if;
  delete from public.chore_instances
    where family_id = p_family and one_off and chore_id = p_chore_id;
end;
$$;

revoke execute on function public.add_one_off_chore(text, text, text, int, text, jsonb) from public, anon;
revoke execute on function public.delete_one_off_chore(text, text) from public, anon;
grant execute on function public.add_one_off_chore(text, text, text, int, text, jsonb) to authenticated;
grant execute on function public.delete_one_off_chore(text, text) to authenticated;

create or replace view public.week_tasks with (security_invoker = true) as
select i.family_id, i.period_id,
  jsonb_agg(
    case when p.closed and p.end_date < (now() at time zone 'Europe/Oslo')::date
              and i.status in ('approved', 'missed')
      then jsonb_strip_nulls(jsonb_build_object(
        'id', i.id, 'child_id', i.child_id, 'chore_id', i.chore_id, 'mission_id', i.mission_id,
        'origin_period_id', i.origin_period_id, 'title', i.title, 'amount_kr', i.amount_kr,
        'choice_group', i.choice_group, 'sort_order', i.sort_order, 'status', i.status,
        'submitted_on', i.submitted_on, 'checked', i.checked, 'shared', i.shared,
        'taken_by', i.taken_by, 'eget_omrade', i.eget_omrade, 'one_off', nullif(i.one_off, false)))
      else to_jsonb(i) - 'period_id' - 'family_id'
    end order by i.id
  ) as tasks
from public.chore_instances i
left join public.periods p on p.id = i.period_id and p.family_id = i.family_id
group by i.family_id, i.period_id;

insert into public.schema_version (id, version)
  values (true, '1.70.0')
  on conflict (id) do update set version = excluded.version, updated_at = now();
