// Syntetiske data for målinger og tester. Speiler week_tasks i schema.sql.
export function weekTasks(tables, day) {
  const periods = new Map(tables.periods.map(row => [row.id, row]));
  const weeks = new Map();
  for (const { family_id, period_id, ...task } of tables.instances) {
    if (!weeks.has(period_id)) weeks.set(period_id, { family_id, period_id, tasks: [] });
    const period = periods.get(period_id);
    if (period?.closed && period.end_date < day && ["approved", "missed"].includes(task.status)) {
      for (const key of ["done_criteria", "criteria_done", "instructions", "instruction_image", "review_note"]) delete task[key];
      for (const key of Object.keys(task)) if (task[key] == null) delete task[key];
    }
    weeks.get(period_id).tasks.push(task);
  }
  return [...weeks.values()];
}
