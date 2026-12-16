-- 1.55.0 → 1.59.0. Allerede installert i KryssAv. Kjør som én transaksjon.
do $$
begin
  if (select version from public.schema_version where id for update) is distinct from '1.55.0' then
    raise exception 'Forventet databaseskjema 1.55.0 før week_tasks';
  end if;
end $$;

-- Fra 1.59. Én rad per uke. Behold alle oppgaver, også oppdrag og oppgaver
-- flyttet fra andre uker. RLS på begge tabeller gjelder for den som leser.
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
        'taken_by', i.taken_by, 'eget_omrade', i.eget_omrade))
      else to_jsonb(i) - 'period_id' - 'family_id'
    end order by i.id
  ) as tasks
from public.chore_instances i
left join public.periods p on p.id = i.period_id and p.family_id = i.family_id
group by i.family_id, i.period_id;

revoke all on public.week_tasks from public, anon, authenticated;
grant select on public.week_tasks to authenticated;

-- Til slutt: versjonen. Den settes bare når resten av filen har gått gjennom.
insert into public.schema_version (id, version)
  values (true, '1.59.0')
  on conflict (id) do update set version = excluded.version, updated_at = now();
