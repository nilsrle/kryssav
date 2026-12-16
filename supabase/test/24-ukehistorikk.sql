-- Ukesammendrag skal ha samme tilgang som oppgavene og la detaljene ligge urørt.
begin;
insert into public.periods (id, family_id, child_id, start_date, end_date, period_index, closed)
values ('fugl-berg_2019-01-01','f-2','fugl-berg','2019-01-01','2019-01-07',-400,true);
insert into public.chore_instances
  (id, family_id, child_id, period_id, origin_period_id, chore_id, title, amount_kr, status, instructions, submitted_on)
select 'i-fugl-berg_2019-01-01-test159-'||n, 'f-2', 'fugl-berg', 'fugl-berg_2019-01-01', 'fugl-berg_2019-01-01',
  'test159-'||n, 'Vask', 35, case n when 1 then 'approved' when 2 then 'missed' else 'pending' end,
  'Bruk såpe', '2019-01-06' from generate_series(1,3) n;
select test.ok(not has_table_privilege('anon','public.week_tasks','select'), 'Ingen anonym tilgang');
select test.ok(not has_table_privilege('authenticated','public.week_tasks','update'), 'Bare lesing');
set local role authenticated;
select test.login('22222222-2222-2222-2222-222222222222');
select test.ok((select jsonb_array_length(tasks) = 3 and tasks->0->>'submitted_on' = '2019-01-06'
  and tasks->0->>'amount_kr' = '35' and not (tasks->0 ? 'instructions') and not (tasks->1 ? 'instructions')
  and tasks->2->>'instructions' = 'Bruk såpe' from public.week_tasks where period_id='fugl-berg_2019-01-01'),
  'Avsluttede oppgaver har sammendrag, ventende har detaljer');
select test.ok((select instructions = 'Bruk såpe' from public.chore_instances where id='i-fugl-berg_2019-01-01-test159-1'), 'Eksport beholder instruksjoner');
select test.ok(not exists (
  select 1 from public.week_tasks w cross join lateral jsonb_array_elements(w.tasks) task
  where not exists (select 1 from public.chore_instances i where i.id=task->>'id' and i.family_id=w.family_id)
), 'Barn får aldri flere oppgaver gjennom ukevisningen');
select test.ok((select sum(jsonb_array_length(tasks)) from public.week_tasks) =
  (select count(*) from public.chore_instances), 'Alle synlige oppgaver er med');
rollback;
