-- Migrering til 1.73.0: Spontan påskjønnelse («Gi en bonus»).
-- Idempotent: kan kjøres på en database på 1.72.0 eller nyere.

create or replace function public.give_bonus(
  p_family text,
  p_child text,
  p_reason text,
  p_amount_kr int,
  p_payer text default null,
  p_thanks text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  today date := (now() at time zone 'Europe/Oslo')::date;
  clean_reason text := btrim(coalesce(p_reason, ''));
  clean_thanks text := nullif(btrim(coalesce(p_thanks, '')), '');
  kid public.children%rowtype;
  per public.periods%rowtype;
  has_period boolean := false;
  target_period_id text;
  who text;
  existing public.payouts%rowtype;
  pay_id text;
  detail_line jsonb;
  merged boolean := false;
begin
  if not public.is_parent(p_family) then
    raise exception 'bare en forelder kan gi bonus';
  end if;
  if clean_reason = '' then
    raise exception 'skriv kort hva bonusen er for';
  end if;
  if char_length(clean_reason) > 80 then
    raise exception 'begrunnelsen kan ha 80 tegn';
  end if;
  if p_amount_kr is null or p_amount_kr < 1 or p_amount_kr > 10000 then
    raise exception 'skriv beløpet som et helt tall fra 1 til 10 000';
  end if;
  if clean_thanks is not null and char_length(clean_thanks) > 200 then
    clean_thanks := left(clean_thanks, 200);
  end if;

  select * into kid from public.children where id = p_child and family_id = p_family for share;
  if not found then
    raise exception 'fant ikke barnet';
  end if;

  perform set_config('fugl.trusted', '1', true);
  perform public.maintain_periods();

  -- Finn barnets pågående uke, eller siste uke som har startet. Har barnet aldri hatt en uke, brukes en egen bonus-id.
  select * into per from public.periods
    where family_id = p_family and child_id = kid.id and start_date <= today and end_date >= today
    order by start_date desc, id desc
    limit 1
    for update;
  if found then
    has_period := true;
  else
    select * into per from public.periods
      where family_id = p_family and child_id = kid.id and start_date <= today
      order by start_date desc, id desc
      limit 1
      for update;
    if found then
      has_period := true;
    end if;
  end if;

  target_period_id := case when has_period then per.id else 'bonus-' || kid.id || '_' || today::text end;

  who := nullif(btrim(coalesce(p_payer, '')), '');
  if who is null then
    if has_period then
      who := public.payer_for(per, kid);
    else
      select id into who from public.adults where family_id = p_family order by position, id collate "C" limit 1;
      who := coalesce(who, 'nils');
    end if;
  end if;
  if exists (select 1 from public.adults where family_id = p_family)
    and not exists (select 1 from public.adults where family_id = p_family and id = who) then
    raise exception 'den som skal betale, finnes ikke i familien';
  end if;

  detail_line := jsonb_build_array(jsonb_build_object('title', clean_reason, 'amountKr', p_amount_kr, 'bonus', true));

  select * into existing from public.payouts
    where family_id = p_family and period_id = target_period_id and child_id = kid.id and payer = who and not paid
    order by created_at desc, id desc
    limit 1
    for update;
  if found then
    update public.payouts
      set bonus_kr = bonus_kr + p_amount_kr,
          amount_kr = amount_kr + p_amount_kr,
          detail = coalesce(detail, '[]'::jsonb) || detail_line,
          created_at = now(),
          thanks = coalesce(clean_thanks, thanks)
      where id = existing.id;
    pay_id := existing.id;
    merged := true;
  else
    pay_id := 'pay-' || target_period_id || '-' || substr(md5(gen_random_uuid()::text), 1, 8);
    insert into public.payouts (
      id, family_id, period_id, child_id, amount_kr, bonus_kr, chore_kr, payer, detail, paid, paid_at, created_at, thanks
    ) values (
      pay_id, p_family, target_period_id, kid.id, p_amount_kr, p_amount_kr, 0, who, detail_line,
      false, null, now(), clean_thanks
    );
  end if;

  -- Varsel til barnet (aldri hilsen-teksten i push).
  perform public.queue_child_push(kid.id,
    'Du fikk en bonus!',
    'Så fint! Du fikk ' || public.push_kr(p_amount_kr) || ' i bonus.'
      || case when clean_thanks is not null then ' Åpne appen, du har fått en hilsen.' else '' end,
    'meg');

  return jsonb_build_object('id', pay_id, 'period_id', target_period_id, 'payer', who, 'merged', merged);
end;
$$;

revoke execute on function public.give_bonus(text, text, text, int, text, text) from public, anon;
grant execute on function public.give_bonus(text, text, text, int, text, text) to authenticated;

insert into public.schema_version (id, version)
  values (true, '1.73.0')
  on conflict (id) do update set version = excluded.version, updated_at = now();
