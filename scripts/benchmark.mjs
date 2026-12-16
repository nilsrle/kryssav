// Lokale, syntetiske data. Bruk samme maskin og Node-versjon før og etter en endring.
import { performance } from "node:perf_hooks";
import { addDays, blankState, materialize } from "../js/logic.js";
import { renderApp } from "../js/render.js";
import { tablesFromState } from "../js/map.js";
import { planCloudSave } from "../js/storage.js";

const today = "2026-12-16";

function history(weeks) {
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

function median(run) {
  for (let i = 0; i < 4; i++) run();
  const samples = Array.from({ length: 15 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  });
  return Number(samples.sort((a, b) => a - b)[7].toFixed(3));
}

function measure(weeks) {
  const state = history(weeks);
  const before = structuredClone(state);
  const vm = {
    mode: "cloud", role: "child", authView: "app", today, state,
    child: state.children[0], children: state.children, helpOpen: new Set(), install: {},
  };
  return {
    uker: weeks, oppgaver: state.instances.length,
    KiB: Math.round(Buffer.byteLength(JSON.stringify(tablesFromState(state).instances)) / 1024),
    kopi: median(() => structuredClone(state)),
    lagringsplan: median(() => planCloudSave(before, state)),
    Oppgaver: median(() => renderApp({ ...vm, tab: "oppgaver" })),
    Meg: median(() => renderApp({ ...vm, tab: "meg" })),
    medFeiring: median(() => renderApp({ ...vm, tab: "meg", celebrate: { title: "Hurra!", text: "Bra!" } })),
  };
}

console.log(`Node ${process.version} · median i ms uten nettverk eller DOM`);
measure(52); // Varm opp de samme kodeveiene før første rad.
console.table([4, 52, 156, 260].map(measure));
