import { addDays, blankState, materialize } from "../js/logic.js";

export const today = "2026-12-16";

export function history(weeks) {
  const state = materialize(blankState(today), today);
  const child = state.children[0];
  const tasks = [...state.instances];
  const period = state.periods[tasks[0].periodId];
  child.anchorDate = addDays(today, -7 * weeks);
  for (let i = 1; i <= weeks; i++) {
    const start = addDays(today, -7 * i);
    const end = addDays(start, 6);
    const id = `${child.id}_${start}`;
    state.periods[id] = { ...period, id, start, end, index: weeks - i, closed: true, requirementsFrozen: true };
    for (const task of tasks) {
      state.instances.push({
        ...task, id: `${task.id}-${i}`, periodId: id, originPeriodId: id, status: "approved",
        submittedOn: end, checked: true, criteriaDone: task.doneCriteria,
      });
    }
    state.payouts.push({
      id: `p${i}`, periodId: id, childId: child.id, payer: "mom", amountKr: 370,
      bonusKr: 0, paid: true, createdAt: `${end}T12:00:00Z`,
    });
  }
  return materialize(state, today);
}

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
