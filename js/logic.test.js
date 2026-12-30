import assert from "node:assert/strict";
import test from "node:test";
import { birdMarkup, birdTricks } from "./bird.js";
import {
  addDays,
  addOneOffChore,
  deleteOneOffChore,
  oneOffJobsFor,
  openChildrenForOneOff,
  birdReaction, BIRD_PERSONALITIES, personalityId,
  birdClothes,
  wardrobeProgress, newGarments, CHRISTMAS, GARMENTS, birdGoal,
  validWardrobe,
  safeImage,
  BIRD_UNLOCKS,
  birdAwards,
  taskProgress,
  wornOutfit,
  saveChoices,
  indexInstances,
  formatKr,
  answerOffer,
  approveMission,
  bonusProgress,
  cancelMission,
  counterMission,
  MAX_OPEN_MISSIONS,
  missionsFor,
  openMissions,
  proposeMission,
  rejectMission,
  validateMission,
  withdrawMission,
  CHORE_ICONS,
  childrenOf,
  choreIcon,
  choresFor,
  guessIcon,
  instanceIcon,
  MISSION_ICON,
  walletFor,
  approvePending,
  PAY_LATE_DAYS,
  GOAL_MAX_KR,
  achievedGoals,
  activeGoal,
  endGoal,
  goalProgress,
  giveBonus,
  payerReminders,
  payerTotals,
  setGoal,
  spontaneousBonusKr,
  validateGoal,
  weeklyBonusKr,
  unpaidDays,
  unpaidLabel,
  WEEKS_SHOWN,
  weeksAchieved, achievementHistory,
  approvalPreview,
  birdProgress,
  blankState as freshState,
  normalizeChild,
  osloToday,
  deleteChore,
  duplicateChore,
  LIMITS,
  MAX_ADULTS,
  formatMoment,
  formatRange,
  groupsOf,
  installDevice,
  installOffer,
  pushOffer,
  vapidKeyBytes,
  isAppleTouch,
  isHere,
  markReminded,
  markPaid,
  materialize,
  nextPeriodStart,
  occurrenceLabel,
  occurrenceOf,
  copyRows,
  catalogRows,
  weekPotential,
  choreCopies,
  saveChoreRow,
  deleteChoreRow,
  parseTimes,
  MAX_TIMES,
  moveRow,
  stepMoves,
  reorderInstances,
  instanceSort,
  periodForDate,
  periodIsEmpty,
  periodQualifies,
  periodSummaries,
  pickChore,
  reorderChore,
  reorderDuty,
  REMINDER_WINDOW_HOURS,
  reminderPlan,
  homeName,
  payerFor,
  payerModes,
  payerName,
  removeAdult,
  removeChild,
  setPayerOverride,
  updateFamily,
  updateSettings,
  normalizeSettings,
  sendBack,
  sharedClaimer,
  setChildReminder,
  stats,
  streakInfo,
  submitWeek,
  toggleCriterion,
  toggleDuty,
  dutyDone,
  toggleInstance,
  unpickChore,
  upgradeLegacyState,
  upsertChild,
  upsertChore,
  upsertDuty,
  weekdayOf,
  isIsoDate,
  MAX_PAUSE_DAYS,
  pausedOn,
  pauseOf,
  pauseWeeks,
  setPause,
} from "./logic.js";

// Testene bruker en fast, oppdiktet ukeplan, så datoene i testene ikke avhenger av når de kjøres.
// Prøvemodus starter i dag med én uke om gangen (DEMO-01).
const TEST_PLAN = { anchorDate: "2026-11-27", cycleDays: 14, stayDays: 7 };
const blankState = () => {
  const state = freshState();
  state.children = state.children.map((child) => ({ ...child, ...TEST_PLAN }));
  return state;
};
import { readFileSync } from "node:fs";

const anchor = blankState().children[0];

function task(state, choreId, periodId = "fugl_2026-12-11") {
  return state.instances.find((item) => item.periodId === periodId && item.choreId === choreId);
}

test("prøvemodus starter i dag med én uke om gangen, uten fast dato eller eksempeladresser (DEMO-01)", () => {
  const child = freshState("2027-03-05").children[0];
  assert.equal(child.anchorDate, "2027-03-05");
  assert.equal(child.cycleDays, 7);
  assert.equal(child.stayDays, 6);
  assert.equal(freshState().children[0].anchorDate, osloToday());
  assert.equal(normalizeChild({ name: "Mia" }).anchorDate, osloToday());
  assert.equal(normalizeChild({ name: "Mia", anchorDate: "2027-01-01" }).anchorDate, "2027-01-01");
  // Den gamle faste datoen og eksempeladressene står ikke i koden som publiseres eller i schema.sql.
  for (const file of ["js/logic.js", "js/render.js", "supabase/schema.sql"]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.equal(text.includes(TEST_PLAN.anchorDate), false, file);
    assert.equal(text.includes("bytt-ut-"), false, file);
  }
});

test("fredag til fredag annenhver uke", () => {
  assert.equal(weekdayOf("2026-11-27"), 5);
  assert.equal(weekdayOf("2026-12-04"), 5);
  assert.equal(isHere("2026-11-27", anchor), true);
  assert.equal(isHere("2026-12-02", anchor), true);
  assert.equal(isHere("2026-12-04", anchor), true);
  assert.equal(isHere("2026-12-05", anchor), false);
  assert.equal(isHere("2026-12-10", anchor), false);
  assert.equal(isHere("2026-12-11", anchor), true);
  assert.equal(isHere("2026-12-18", anchor), true);
  assert.equal(isHere("2026-12-19", anchor), false);
  assert.equal(isHere("2026-12-24", anchor), false);
  assert.equal(isHere("2026-12-25", anchor), true);
  assert.equal(periodForDate("2026-12-02", anchor).id, "fugl_2026-11-27");
  assert.equal(periodForDate("2026-12-02", anchor).end, "2026-12-04");
  assert.equal(periodForDate("2026-12-15", anchor).id, "fugl_2026-12-11");
  assert.equal(periodForDate("2026-12-15", anchor).end, "2026-12-18");
  assert.equal(periodForDate("2026-12-20", anchor), null);
  assert.equal(nextPeriodStart("2026-12-02", anchor), "2026-12-11");
  assert.equal(nextPeriodStart("2026-12-15", anchor), "2026-12-25");
  assert.equal(nextPeriodStart("2026-12-20", anchor), "2026-12-25");
  assert.equal(formatRange("2026-11-27", "2026-12-04"), "27. november – 4. desember");
  assert.equal(formatRange("2026-12-11", "2026-12-18"), "11.–18. desember");
});

test("et tidspunkt vises i norsk tid, også over midnatt og om sommeren", () => {
  assert.equal(formatMoment("2026-12-05T13:08:00Z"), "5. desember kl. 14.08");
  assert.equal(formatMoment("2026-12-05T23:30:00+00:00"), "6. desember kl. 00.30");
  assert.equal(formatMoment("2027-07-01T06:05:00Z"), "1. juli kl. 08.05");
  assert.equal(formatMoment(""), "");
  assert.equal(formatMoment(null), "");
  assert.equal(formatMoment("ikke et tidspunkt"), "");
});

test("hun tjener per godkjent oppgave, selv om listen ikke er full", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = task(state, "bad");
  toggleInstance(state, bath.id);
  const submitted = submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  assert.equal(submitted.ok, true);
  assert.equal(bath.status, "pending");
  const approved = approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z");
  assert.equal(approved.ok, true);
  // approve_week i databasen får oppgavene som ble godkjent, og stopper hvis andre venter.
  assert.deepEqual(approved.instances.map((item) => item.id), [bath.id]);
  assert.equal(approved.payout.choreKr, 80);
  assert.equal(approved.payout.bonusKr, 0);
  assert.equal(stats(state).earned, 80);
  assert.equal(stats(state).unpaid, 80);
  assert.equal(streakInfo(state, "2026-12-15").streak, 0);
});

test("bonus når X oppgaver er godkjent i perioden, uten streak-penger", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of state.instances) toggleInstance(state, instance.id);
  assert.equal(submitWeek(state, "fugl_2026-12-11", "2026-12-15").ok, true);
  const approved = approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z");
  assert.equal(approved.payout.choreKr, 370);
  assert.equal(approved.payout.bonusKr, 50);
  assert.equal(approved.payout.amountKr, 420);
  assert.equal(streakInfo(state, "2026-12-15").streak, 1);
  assert.equal(streakInfo(state, "2026-12-15").completedWeeks, 1);
  const again = approvePending(state, "fugl_2026-12-11", "2026-12-15");
  assert.equal(again.ok, false);
  assert.equal(state.payouts.length, 1);
});

test("Godkjenn-knappen viser antall, beløp og bonus før forelderen trykker", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of state.instances) toggleInstance(state, instance.id);
  assert.equal(submitWeek(state, "fugl_2026-12-11", "2026-12-15").ok, true);
  const preview = approvalPreview(state, "fugl_2026-12-11");
  assert.equal(preview.count, 7);
  assert.equal(preview.choreKr, 370);
  assert.equal(preview.bonusKr, 50);
  assert.equal(preview.amountKr, 420);
  const approved = approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z");
  assert.equal(approved.payout.amountKr, preview.amountKr);
  assert.equal(approved.payout.payer, preview.payer);
  assert.equal(approvalPreview(state, "fugl_2026-12-11").count, 0);
  assert.equal(approvalPreview(state, "fugl_2026-12-11").amountKr, 0);
});

test("takken fra forelderen lagres på utbetalingen, trimmet og kort", () => {
  const state = materialize(blankState(), "2026-12-15");
  toggleInstance(state, task(state, "bad").id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  const approved = approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z", `  ${"Takk! ".repeat(60)}  `);
  assert.equal(approved.payout.thanks.length, 200);
  assert.ok(approved.payout.thanks.startsWith("Takk!"));
  const other = materialize(blankState(), "2026-12-15");
  toggleInstance(other, task(other, "bad").id);
  submitWeek(other, "fugl_2026-12-11", "2026-12-15");
  assert.equal(approvePending(other, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z", "   ").payout.thanks, null);
});

test("én oppgave kan sendes tilbake med sin egen beskjed, resten godkjennes", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = task(state, "bad");
  const shoes = task(state, "gang");
  toggleInstance(state, bath.id);
  toggleInstance(state, shoes.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  assert.equal(sendBack(state, "fugl_2026-12-11", [bath.id], "Speilet er ikke klart.", "2026-12-15").ok, true);
  assert.equal(bath.status, "open");
  assert.equal(bath.reviewNote, "Speilet er ikke klart.");
  assert.equal(shoes.status, "pending");
  assert.equal(approvalPreview(state, "fugl_2026-12-11").count, 1);
  const approved = approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z");
  assert.equal(approved.payout.choreKr, shoes.amountKr);
  assert.equal(bath.status, "open");
});

test("delvis innsending lar uferdige oppgaver stå åpne til uken er over, og neste uke starter på nytt", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = task(state, "bad");
  toggleInstance(state, bath.id);
  const submitted = submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  assert.equal(submitted.ok, true);
  assert.equal(bath.status, "pending");
  assert.equal(task(state, "gang").status, "open");
  assert.equal(state.periods["fugl_2026-12-11"].closed, false);
  assert.equal(approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T12:00:00Z").payout.choreKr, 80);
  assert.equal(streakInfo(state, "2026-12-15").streak, 0);

  materialize(state, "2026-12-26");
  assert.equal(state.periods["fugl_2026-12-11"].closed, true);
  const fresh = state.instances.find((item) => item.periodId === "fugl_2026-12-25" && item.choreId === "gang");
  assert.equal(fresh.status, "open");
  assert.equal(fresh.checked, false);
  assert.equal(fresh.id, "i-fugl_2026-12-25-gang");
  assert.equal(state.instances.filter((item) => item.periodId === "fugl_2026-12-11" && item.choreId === "gang" && item.status === "missed").length, 1);
  assert.equal(state.instances.filter((item) => item.periodId === "fugl_2026-12-25" && item.status === "open").length, 7);
});

test("en uke som ikke sendes inn, stenges når perioden er over", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = state.instances.find((item) => item.choreId === "bad");
  toggleInstance(state, bath.id);
  materialize(state, "2026-12-19");
  assert.equal(bath.status, "missed");
  assert.equal(state.payouts.length, 0);
  assert.equal(state.instances.filter((item) => item.periodId === "fugl_2026-12-25").length, 0);
  materialize(state, "2026-12-25");
  const fresh = state.instances.filter((item) => item.periodId === "fugl_2026-12-25" && item.status === "open");
  assert.equal(fresh.length, 7);
  assert.ok(fresh.every((item) => !item.checked));
  const late = sendBack(state, "fugl_2026-12-11", [bath.id], "For sent.", "2026-12-26");
  assert.equal(late.ok, false);
});

test("med innsending ved ukeslutt sendes det som er huket av, inn på siste dag", () => {
  const state = materialize(blankState(), "2026-12-15");
  assert.equal(state.settings.autoSubmit, false);
  updateSettings(state, { autoSubmit: true });
  const period = state.periods["fugl_2026-12-11"];
  const bath = task(state, "bad");
  const hall = task(state, "gang");
  toggleInstance(state, bath.id);
  toggleCriterion(state, hall.id, "Sko på plass");
  materialize(state, addDays(period.end, 1));
  assert.equal(bath.status, "pending");
  assert.equal(bath.submittedOn, period.end);
  assert.equal(bath.checked, true);
  assert.equal(hall.status, "missed");
  assert.deepEqual(hall.criteriaDone, []);
  assert.equal(period.closed, true);
  assert.equal(approvalPreview(state, period.id).count, 1);
  const approved = approvePending(state, period.id, addDays(period.end, 2), "2026-12-20T18:00:00Z");
  assert.equal(approved.payout.choreKr, 80);
  materialize(state, addDays(period.end, 3));
  assert.equal(bath.status, "approved");
});

test("innsending ved ukeslutt gir streak når hele listen er huket av", () => {
  const state = materialize(blankState(), "2026-12-15");
  updateSettings(state, { autoSubmit: true });
  const period = state.periods["fugl_2026-12-11"];
  for (const instance of [...state.instances]) toggleInstance(state, instance.id);
  materialize(state, addDays(period.end, 1));
  assert.equal(streakInfo(state, addDays(period.end, 1)).pendingWouldQualify, true);
  approvePending(state, period.id, addDays(period.end, 1), "2026-12-19T09:00:00Z");
  assert.equal(streakInfo(state, addDays(period.end, 1)).streak, 1);
});

test("innsending ved ukeslutt tar ikke med en oppgave der et punkt mangler", () => {
  const state = materialize(blankState(), "2026-12-15");
  updateSettings(state, { autoSubmit: true });
  const bath = task(state, "bad");
  toggleInstance(state, bath.id);
  // Skal ikke skje i appen, men databasen kan ha en slik rad.
  bath.criteriaDone = bath.criteriaDone.slice(1);
  materialize(state, "2026-12-19");
  assert.equal(bath.status, "missed");
  assert.equal(bath.checked, false);
});

test("valget om innsending ved ukeslutt er av med mindre det er slått på", () => {
  assert.equal(normalizeSettings({}).autoSubmit, false);
  assert.equal(normalizeSettings({ autoSubmit: "true" }).autoSubmit, false);
  assert.equal(normalizeSettings({ autoSubmit: true }).autoSubmit, true);
  const state = materialize(blankState(), "2026-12-15");
  updateSettings(state, { autoSubmit: true });
  updateSettings(state, { reminderHour: 19 });
  assert.equal(state.settings.autoSubmit, true);
});

test("hele listen innen fristen gir streak, for sen uke bryter den", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of [...state.instances]) toggleInstance(state, instance.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-18");
  approvePending(state, "fugl_2026-12-11", "2026-12-18", "2026-12-18T20:00:00Z");
  assert.equal(streakInfo(state, "2026-12-18").streak, 1);

  materialize(state, "2026-12-26");
  assert.equal(streakInfo(state, "2026-12-26").streak, 1);
  const second = state.instances.filter((item) => item.periodId === "fugl_2026-12-25" && item.status === "open");
  assert.equal(second.length, 7);
  materialize(state, "2027-01-02");
  assert.equal(streakInfo(state, "2027-01-02").streak, 0);
  assert.equal(streakInfo(state, "2027-01-02").completedWeeks, 1);
});

test("LOGIC-01: en uke uten oppgaver verken teller eller bryter rekken", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of [...state.instances]) toggleInstance(state, instance.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-18");
  approvePending(state, "fugl_2026-12-11", "2026-12-18", "2026-12-18T20:00:00Z");
  assert.equal(streakInfo(state, "2026-12-18").streak, 1);

  // Ferie: foreldrene fjerner oppgavene før neste uke.
  const chores = state.chores;
  state.chores = [];
  materialize(state, "2026-12-26");
  const holiday = state.periods["fugl_2026-12-25"];
  assert.equal(state.instances.filter((item) => item.periodId === holiday.id).length, 0);
  assert.equal(periodIsEmpty(state, holiday), true);
  materialize(state, "2027-01-02");
  assert.equal(streakInfo(state, "2027-01-02").streak, 1);
  assert.equal(streakInfo(state, "2027-01-02").completedWeeks, 1);
  assert.equal(periodSummaries(state, "2027-01-02").find((row) => row.period.id === holiday.id).status, "tom");

  // Oppgavene kommer tilbake, og neste hele uke gir to på rad.
  state.chores = chores;
  materialize(state, "2027-01-08");
  for (const item of state.instances.filter((row) => row.periodId === "fugl_2027-01-08")) toggleInstance(state, item.id);
  assert.equal(submitWeek(state, "fugl_2027-01-08", "2027-01-08").ok, true);
  approvePending(state, "fugl_2027-01-08", "2027-01-08", "2027-01-08T20:00:00Z");
  assert.equal(streakInfo(state, "2027-01-08").streak, 2);
  assert.equal(streakInfo(state, "2027-01-08").completedWeeks, 2);
});

test("LOGIC-01: en uke med et valg barnet ikke tok, er ikke tom", () => {
  const state = blankState();
  state.chores = [];
  upsertChore(state, { title: "Vindu", amountKr: 10, childId: "fugl", choiceGroup: "Ekstra" });
  upsertChore(state, { title: "Dør", amountKr: 10, childId: "fugl", choiceGroup: "Ekstra" });
  materialize(state, "2026-12-15");
  const period = state.periods["fugl_2026-12-11"];
  assert.equal(state.instances.filter((item) => item.periodId === period.id).length, 0);
  materialize(state, "2026-12-19");
  assert.equal(periodIsEmpty(state, period), false);
  assert.equal(periodSummaries(state, "2026-12-19").find((row) => row.period.id === period.id).status, "ikke-fullfort");
});

test("to hele uker på rad øker streaken, uten pengebonus", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of state.instances.filter((item) => item.status === "open")) toggleInstance(state, instance.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-16");
  approvePending(state, "fugl_2026-12-11", "2026-12-16", "2026-12-16T12:00:00Z");
  materialize(state, "2026-12-26");
  for (const instance of state.instances.filter((item) => item.periodId === "fugl_2026-12-25" && item.status === "open")) {
    toggleInstance(state, instance.id);
  }
  submitWeek(state, "fugl_2026-12-25", "2026-12-28");
  const payout = approvePending(state, "fugl_2026-12-25", "2026-12-28", "2026-12-28T12:00:00Z").payout;
  assert.equal(streakInfo(state, "2026-12-28").streak, 2);
  assert.equal(payout.bonusKr, 50);
  assert.equal(payout.choreKr, 370);
  assert.equal(birdProgress(2).current.id, "bow");
  assert.equal(birdProgress(2).next.id, "beanie");
});

test("forelder kan sende tilbake med én beskjed", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = task(state, "bad");
  toggleInstance(state, bath.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  const result = sendBack(state, "fugl_2026-12-11", [bath.id], "Speilet er ikke klart.", "2026-12-15");
  assert.equal(state.periods["fugl_2026-12-11"].closed, false);
  assert.equal(result.ok, true);
  assert.equal(bath.status, "open");
  assert.equal(bath.checked, false);
  assert.equal(bath.reviewNote, "Speilet er ikke klart.");
  assert.equal(state.payouts.length, 0);
  const missing = sendBack(state, "fugl_2026-12-11", [bath.id], "");
  assert.equal(missing.ok, false);
});

test("ferdig-punkter kan hukes av og styrer oppgaven", () => {
  const state = materialize(blankState(), "2026-12-15");
  const bath = task(state, "bad");
  toggleCriterion(state, bath.id, "Speil klart");
  assert.equal(bath.checked, false);
  toggleCriterion(state, bath.id, "Håndkle på krok");
  toggleCriterion(state, bath.id, "Søppel tømt");
  assert.equal(bath.checked, true);
  const submitted = submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  assert.equal(submitted.ok, true);
});

test("velg X av Y og eget område", () => {
  const state = materialize(blankState(), "2026-12-15");
  upsertChore(state, {
    id: "rom",
    title: "Rydd pulten",
    amountKr: 40,
    position: 3,
    childId: "fugl",
    egetOmrade: true,
    doneCriteria: [],
    instructions: "Bøker i hylla.",
  });
  upsertChore(state, {
    id: "stov",
    title: "Støvsug trappa",
    amountKr: 60,
    position: 4,
    childId: "fugl",
    choiceGroup: "Ekstra",
    choicePick: 1,
    doneCriteria: [],
  });
  upsertChore(state, {
    id: "vindu",
    title: "Puss et vindu",
    amountKr: 60,
    position: 5,
    childId: "fugl",
    choiceGroup: "Ekstra",
    choicePick: 1,
    doneCriteria: [],
  });
  materialize(state, "2026-12-15");
  assert.ok(state.instances.some((item) => item.choreId === "rom"));
  assert.equal(state.instances.some((item) => item.choreId === "stov"), false);
  assert.equal(pickChore(state, "fugl_2026-12-11", "stov").ok, true);
  assert.equal(pickChore(state, "fugl_2026-12-11", "vindu").ok, false);
  unpickChore(state, "fugl_2026-12-11", "stov");
  assert.equal(pickChore(state, "fugl_2026-12-11", "vindu").ok, true);
});

test("endring av åpen oppgave gjelder nå, stengt beløp står", () => {
  const state = materialize(blankState(), "2026-12-15");
  const gang = task(state, "gang");
  upsertChore(state, { ...state.chores.find((item) => item.id === "gang"), amountKr: 15, title: "Gangen" });
  assert.equal(gang.amountKr, 15);
  assert.equal(gang.title, "Gangen");
  const bath = task(state, "bad");
  toggleInstance(state, bath.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T12:00:00Z");
  upsertChore(state, { ...state.chores.find((item) => item.id === "bad"), amountKr: 10, title: "Badet, nytt navn" });
  assert.equal(bath.amountKr, 80);
  assert.equal(bath.title, "Vask badet oppe");
  materialize(state, "2026-12-19");
  upsertChore(state, { ...state.chores.find((item) => item.id === "gang"), amountKr: 99, title: "Annet" });
  assert.equal(gang.amountKr, 15);
  assert.equal(gang.status, "missed");
  deleteChore(state, "oppvask-1");
  assert.equal(state.instances.some((item) => item.choreId === "oppvask-1" && item.status === "open"), false);
  assert.equal(state.instances.some((item) => item.choreId === "oppvask-2"), true);
});

test("påminnelse treffer bare midt i uken når noe gjenstår", () => {
  const state = materialize(blankState(), "2026-12-15");
  const plan = reminderPlan(state, "fugl", "2026-12-15", 18, 2);
  assert.equal(plan.send, true);
  assert.equal(plan.openCount, 7);
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 17, 2).send, false);
  assert.equal(reminderPlan(state, "fugl", "2026-12-20", 18, 2).reason, "ikke-hos-oss");
  setChildReminder(state, "fugl", 3, 16);
  assert.equal(reminderPlan(state, "fugl", "2026-12-16", 16, 3).send, true);
});

test("samme oppgave to ganger er to egne rader", () => {
  const state = materialize(blankState(), "2026-12-15");
  const copies = state.instances.filter((item) => item.periodId === "fugl_2026-12-11" && item.choreId.startsWith("oppvask"));
  assert.equal(copies.length, 2);
  assert.equal(occurrenceLabel(copies[0], copies, state.chores), "Ta ut av oppvaskmaskin (1/2)");
  assert.equal(occurrenceLabel(copies[1], copies, state.chores), "Ta ut av oppvaskmaskin (2/2)");
  const added = duplicateChore(state, "klaer-1");
  assert.equal(added.ok, true);
  assert.notEqual(added.chore.id, "klaer-1");
  assert.equal(added.chore.title, "Brett klær");
  assert.equal(added.chore.amountKr, 40);
  materialize(state, "2026-12-15");
  const folding = state.instances.filter((item) => item.periodId === "fugl_2026-12-11" && item.title === "Brett klær" && item.status === "open");
  assert.equal(folding.length, 3);
  const labels = folding.map((item) => occurrenceLabel(item, folding, state.chores)).sort();
  assert.deepEqual(labels, ["Brett klær (1/3)", "Brett klær (2/3)", "Brett klær (3/3)"]);
});

test("like kopier står på én rad hos barnet, og hver kopi er sin egen oppgave (1.23.4)", () => {
  const state = materialize(blankState(), "2026-12-15");
  const open = () => state.instances.filter((item) => item.periodId === "fugl_2026-12-11" && item.status === "open").sort(instanceSort);
  const titles = (rows) => rows.map((row) => `${row[0].title} ×${row.length}`);
  // Standardlisten: sju oppgaver, fem rader.
  const rows = copyRows(open(), state);
  assert.equal(open().length, 7);
  assert.equal(rows.length, 5);
  assert.deepEqual(titles(rows).filter((title) => title.endsWith("×2")).sort(), ["Brett klær ×2", "Ta ut av oppvaskmaskin ×2"]);
  const dishes = rows.find((row) => row[0].title === "Ta ut av oppvaskmaskin");
  assert.deepEqual(dishes.map((item) => occurrenceOf(item, open(), state.chores)), [{ index: 1, count: 2 }, { index: 2, count: 2 }]);
  assert.deepEqual(occurrenceOf(rows.find((row) => row.length === 1)[0], open(), state.chores), { index: 1, count: 1 });

  // Huket av eller ikke spiller ingen rolle. Ulikt beløp, punkter, forklaring eller beskjed gir to rader.
  toggleInstance(state, dishes[0].id);
  assert.equal(copyRows(open(), state).length, 5, "En kopi som er huket av, står på samme rad");
  for (const change of [{ amountKr: 60 }, { doneCriteria: ["Alt er tatt ut"] }, { instructions: "Annerledes" }, { reviewNote: "Gjør det om" }, { shared: true }]) {
    const copy = state.instances.find((item) => item.id === dishes[1].id);
    const before = { amountKr: copy.amountKr, doneCriteria: copy.doneCriteria, instructions: copy.instructions, reviewNote: copy.reviewNote, shared: copy.shared };
    Object.assign(copy, change);
    assert.equal(copyRows(open(), state).length, 6, `Ulik ${Object.keys(change)[0]} gir egen rad`);
    Object.assign(copy, before);
  }
  // Et eget oppdrag, et eget område og et valg står alltid alene.
  for (const alone of [{ missionId: "m-1" }, { egetOmrade: true }, { choiceGroup: "Velg en" }]) {
    const copy = state.instances.find((item) => item.id === dishes[1].id);
    Object.assign(copy, alone);
    assert.equal(copyRows(open(), state).length, 6);
    for (const key of Object.keys(alone)) delete copy[key];
  }
  // Ulik status er ulike lister og ulike rader.
  assert.equal(copyRows(state.instances.filter((item) => item.periodId === "fugl_2026-12-11"), state).length, 5);
  state.instances.find((item) => item.id === dishes[1].id).status = "missed";
  assert.equal(copyRows(state.instances.filter((item) => item.periodId === "fugl_2026-12-11"), state).length, 6);
});

test("en rad med kopier flyttes samlet, ett steg om gangen (1.23.4)", () => {
  assert.deepEqual(stepMoves(["a", "b", "c"], ["a", "b", "c"]), []);
  assert.deepEqual(stepMoves(["a", "b", "c"], ["b", "c", "a"]), [{ id: "b", direction: -1 }, { id: "c", direction: -1 }]);
  const row = (...ids) => ids.map((id) => ({ id }));
  const rows = [row("a"), row("b1", "b2"), row("c")];
  assert.deepEqual(moveRow(rows, "b2", -1), ["b1", "b2", "a", "c"]);
  assert.deepEqual(moveRow(rows, "b1", 1), ["a", "c", "b1", "b2"]);
  assert.equal(moveRow(rows, "a", -1), null, "Øverst kan ikke flyttes opp");
  assert.equal(moveRow(rows, "c", 1), null);
  assert.deepEqual(moveRow([row("a"), row("b1", "b2"), row("c1", "c2")], "c1", -1), ["a", "c1", "c2", "b1", "b2"]);

  // Med ekte oppgaver: oppvaskmaskinen flyttes opp forbi raden over, og begge kopiene følger med.
  const state = materialize(blankState(), "2026-12-15");
  const open = () => state.instances.filter((item) => item.periodId === "fugl_2026-12-11" && item.status === "open").sort(instanceSort);
  const before = copyRows(open(), state);
  const at = before.findIndex((r) => r[0].title === "Ta ut av oppvaskmaskin");
  assert.ok(at > 0);
  const target = moveRow(before, before[at][1].id, -1);
  for (const step of stepMoves(open().map((item) => item.id), target)) reorderInstances(state, "fugl_2026-12-11", step.id, step.direction);
  assert.deepEqual(open().map((item) => item.id), target);
  const after = copyRows(open(), state);
  assert.equal(after[at - 1][0].title, "Ta ut av oppvaskmaskin");
  assert.equal(after[at - 1].length, 2);
  assert.equal(after[at][0].id, before[at - 1][0].id, "Raden som stod over, står nå under");

  // Kopier som stod hver for seg fra før, havner sammen.
  const split = [row("b1"), row("a"), row("b2")];
  assert.deepEqual(stepMoves(["b1", "a", "b2"], moveRow([[split[0][0], split[2][0]], split[1]], "a", -1)), [{ id: "a", direction: -1 }]);
});

test("innsendt uke fryser kravene, og streak venter på godkjenning", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of state.instances) toggleInstance(state, instance.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-15");
  approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T12:00:00Z");
  materialize(state, "2026-12-26");
  for (const instance of state.instances.filter((item) => item.periodId === "fugl_2026-12-25" && item.status === "open")) {
    toggleInstance(state, instance.id);
  }
  submitWeek(state, "fugl_2026-12-25", "2027-01-01");
  assert.equal(state.periods["fugl_2026-12-25"].requirementsFrozen, true);
  const frozen = state.periods["fugl_2026-12-25"].requirements.fixedIds.length;
  upsertChore(state, { title: "Ekstra vask", amountKr: 10, position: 20 });
  materialize(state, "2027-01-02");
  assert.equal(state.periods["fugl_2026-12-25"].requirements.fixedIds.length, frozen);
  const info = streakInfo(state, "2027-01-02");
  assert.equal(info.pendingWouldQualify, true);
  assert.equal(info.streak, 1);
});

test("påminnelse klokken 23 venter til samme kveld og kommer ikke etter midnatt", () => {
  const state = materialize(blankState(), "2026-12-15");
  state.settings.reminderWeekday = 2;
  state.settings.reminderHour = 23;
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 0, 2).send, false);
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 23, 2).send, true);
  assert.equal(reminderPlan(state, "fugl", "2026-12-16", 0, 3).send, false);
});

test("påminnelsen tåler at GitHub er sent ute, men sendes bare én gang", () => {
  const state = materialize(blankState(), "2026-12-15");
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 17, 2).reason, "feil-tid");
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 18, 2).send, true);
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 20, 2).send, true);
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 18 + REMINDER_WINDOW_HOURS, 2).reason, "feil-tid");
  assert.equal(reminderPlan(state, "fugl", "2026-12-16", 18, 3).reason, "feil-tid");
  markReminded(state, "fugl", "2026-12-15");
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 20, 2).reason, "allerede-sendt");
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 12, 2, true).send, true);
});

test("LOGIC-02: påminnelsen teller bare det som ikke er huket av", () => {
  const state = materialize(blankState(), "2026-12-15");
  const week = state.instances.filter((item) => item.periodId === "fugl_2026-12-11");
  for (const item of week.slice(0, 5)) toggleInstance(state, item.id);
  const some = reminderPlan(state, "fugl", "2026-12-15", 18, 2);
  assert.equal(some.openCount, 2);
  assert.equal(some.body, "Hei Fugl! Du har fortsatt 2 oppgaver denne uken. Du rekker det.");
  for (const item of week.slice(5)) toggleInstance(state, item.id);
  const all = reminderPlan(state, "fugl", "2026-12-15", 18, 2);
  assert.equal(all.send, true);
  assert.equal(all.openCount, 0);
  assert.equal(all.body, "Hei Fugl! Se over oppgavene dine og send inn uken når du er ferdig.");
  // Med innsending ved ukeslutt går det som er huket av, inn av seg selv.
  updateSettings(state, { autoSubmit: true });
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 18, 2).reason, "sendes-selv");
  updateSettings(state, { autoSubmit: false });
  assert.equal(submitWeek(state, "fugl_2026-12-11", "2026-12-15").ok, true);
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 18, 2).reason, "ingen-apne");
});

test("LOGIC-03: påminnelse også på ukens siste dag, med egen tekst", () => {
  const state = materialize(blankState(), "2026-12-18");
  assert.equal(state.periods["fugl_2026-12-11"].end, "2026-12-18");
  const last = reminderPlan(state, "fugl", "2026-12-18", 18, weekdayOf("2026-12-18"));
  assert.equal(last.send, true);
  assert.equal(last.lastDay, true);
  assert.equal(last.title, "Siste dag i uken");
  assert.equal(last.body, "Hei Fugl! I dag er siste dag i uken. Du har fortsatt 7 oppgaver. Husk å sende inn uken når du er ferdig.");
  assert.equal(reminderPlan(state, "fugl", "2026-12-18", 17, weekdayOf("2026-12-18")).reason, "feil-tid");
  assert.equal(reminderPlan(state, "fugl", "2026-12-17", 18, weekdayOf("2026-12-17")).reason, "feil-tid");
  markReminded(state, "fugl", "2026-12-18");
  assert.equal(reminderPlan(state, "fugl", "2026-12-18", 19, weekdayOf("2026-12-18")).reason, "allerede-sendt");

  // Et barn med kort uke, fredag til søndag, og påminnelse tirsdag: før kom det ingen påminnelse.
  upsertChild(state, { id: "ola", name: "Ola", anchorDate: "2026-12-11", stayDays: 2 });
  upsertChore(state, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  materialize(state, "2026-12-13");
  assert.equal(reminderPlan(state, "ola", "2026-12-13", 18, weekdayOf("2026-12-13")).send, true);
  assert.equal(reminderPlan(state, "ola", "2026-12-15", 18, 2).reason, "ikke-hos-oss");
});

test("rekkefølge blir 0, 1, 2 etter sletting", () => {
  const state = blankState();
  deleteChore(state, "bad");
  const positions = state.chores.map((chore) => chore.position).sort((a, b) => a - b);
  assert.deepEqual(positions, positions.map((_, index) => index));
});

test("2. desember er inne i uken som slutter 4. desember", () => {
  const state = materialize(blankState(), "2026-12-02");
  const open = state.instances.filter((item) => item.periodId === "fugl_2026-11-27" && item.status === "open");
  assert.equal(open.length, 7);
  assert.equal(submitWeek(state, "fugl_2026-11-27", "2026-12-02").ok, false);
  toggleInstance(state, open[0].id);
  assert.equal(submitWeek(state, "fugl_2026-11-27", "2026-12-02").ok, true);
});

test("ugyldig beløp endrer ikke oppgaven", () => {
  const state = blankState();
  const bath = state.chores.find((item) => item.id === "bad");
  const count = state.chores.length;
  assert.equal(upsertChore(state, { title: "Ny oppgave", amountKr: "" }).ok, false);
  assert.equal(state.chores.length, count);
  const rejected = upsertChore(state, { ...bath, amountKr: "80,5" });
  assert.equal(rejected.ok, false);
  assert.match(rejected.message, /hele kroner/);
  assert.equal(state.chores.find((item) => item.id === "bad").amountKr, 80);
  assert.equal(upsertChore(state, { ...bath, amountKr: "80 kr" }).chore.amountKr, 80);
  const saved = upsertChore(state, { ...bath, amountKr: "90" });
  assert.equal(saved.ok, true);
  assert.equal(saved.chore.amountKr, 90);
});

test("hun kan ikke sende inn før uken har startet", () => {
  const state = materialize(blankState(), "2026-11-20");
  assert.equal(state.instances.length, 0);
  assert.equal(addDays("2026-12-25", 7), "2027-01-01");
});

test("installasjonsvalget vises bare når det kan brukes", () => {
  assert.equal(installOffer({ standalone: true, canPrompt: true, apple: true }), "none");
  assert.equal(installOffer({ canPrompt: true }), "prompt");
  assert.equal(installOffer({ apple: true }), "apple");
  assert.equal(installOffer({}), "none");
  assert.equal(installOffer(), "none");
  assert.equal(installOffer({ standalone: true }, true), "none");
  assert.equal(installOffer({ installed: true, device: "android" }, true), "none");
  assert.equal(installOffer({ dismissed: true, canPrompt: true }), "none");
  assert.equal(installOffer({ dismissed: true, canPrompt: true }, true), "prompt");
  assert.equal(installOffer({ device: "desktop" }, true), "guide");
  assert.equal(installOffer({ device: "android" }), "guide");
  assert.equal(installOffer({ outcome: "failed" }), "guide");
});

test("iPhone og iPad gjenkjennes, også iPad som later som den er en Mac", () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
  const android = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
  assert.equal(isAppleTouch(iphone, 5), true);
  assert.equal(isAppleTouch(mac, 5), true);
  assert.equal(isAppleTouch(mac, 0), false);
  assert.equal(isAppleTouch(android, 5), false);
  assert.equal(isAppleTouch(), false);
  assert.equal(installDevice(iphone, 5), "ios");
  assert.equal(installDevice(mac, 5), "ios");
  assert.equal(installDevice(mac, 0), "mac");
  assert.equal(installDevice(android, 5), "android");
  assert.equal(installDevice("Windows Chrome/131.0.0.0 Safari/537.36"), "desktop");
});

// Flere barn.

function family(olaAnchor = "2026-11-27") {
  const state = blankState();
  upsertChild(state, { id: "ola", name: "Ola", ...TEST_PLAN, anchorDate: olaAnchor, bonusAmount: 20, bonusChores: 1 });
  return state;
}

function find(state, childId, choreId, start) {
  return state.instances.find((item) => item.periodId === `${childId}_${start}` && item.choreId === choreId);
}

test("hvert barn har sin egen ukeplan og sine egne uker", () => {
  const state = materialize(family("2026-12-04"), "2026-12-08");
  assert.deepEqual(childrenOf(state).map((child) => child.name), ["Fugl", "Ola"]);
  // Fugls uke 27. november var over før listen ble laget, så den lages ikke i ettertid.
  assert.equal(state.periods["fugl_2026-11-27"], undefined);
  assert.ok(state.periods["ola_2026-12-04"]);
  assert.equal(state.periods["ola_2026-12-04"].childId, "ola");
  assert.equal(state.periods["ola_2026-12-04"].end, "2026-12-11");
  assert.equal(periodForDate("2026-12-08", state.children[1]).id, "ola_2026-12-04");
  assert.equal(periodForDate("2026-12-08", state.children[0]), null);
  // Fuglene sine oppgaver hører til Fugl. Ola har ingen ennå.
  assert.equal(state.instances.filter((item) => item.childId === "ola").length, 0);
  upsertChore(state, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  materialize(state, "2026-12-08");
  assert.equal(state.instances.filter((item) => item.periodId === "ola_2026-12-04").length, 1);
  assert.equal(choresFor(state, "fugl").some((chore) => chore.title === "Rydd rommet"), false);
});

test("to barn kan ha uke fra samme dag uten å blande ukene", () => {
  const state = materialize(family(), "2026-12-02");
  assert.ok(state.periods["fugl_2026-11-27"]);
  assert.ok(state.periods["ola_2026-11-27"]);
  const bath = find(state, "fugl", "bad", "2026-11-27");
  toggleInstance(state, bath.id, "2026-12-02");
  assert.equal(submitWeek(state, "fugl_2026-11-27", "2026-12-02").ok, true);
  assert.equal(state.periods["ola_2026-11-27"].closed, false);
});

test("felles oppgave: den som huker av først, tar den", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  assert.equal(fugl.shared, true);
  assert.equal(ola.status, "open");
  assert.equal(toggleInstance(state, ola.id, "2026-12-02").ok, true);
  assert.equal(fugl.status, "taken");
  assert.equal(fugl.takenBy, "ola");
  assert.equal(sharedClaimer(state, shared.id, "fugl", "2026-11-27", "2026-12-04"), "ola");
  // Fugl kan ikke ta den nå.
  assert.equal(toggleInstance(state, fugl.id, "2026-12-02").ok, false);
  // Ola angrer, og den kommer tilbake hos Fugl.
  toggleInstance(state, ola.id, "2026-12-02");
  assert.equal(fugl.status, "open");
  assert.equal(fugl.takenBy, null);
});

test("LOGIC-01: en uke der et søsken tok alle de felles oppgavene, er tom og bryter ikke rekken", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  toggleInstance(state, find(state, "fugl", shared.id, "2026-11-27").id, "2026-12-02");
  assert.equal(submitWeek(state, "fugl_2026-11-27", "2026-12-02").ok, true);
  const ola = state.periods["ola_2026-11-27"];
  assert.equal(find(state, "ola", shared.id, "2026-11-27").status, "taken");
  assert.equal(periodIsEmpty(state, ola), true);
  materialize(state, "2026-12-12");
  assert.equal(periodSummaries(state, "2026-12-12", "ola").find((row) => row.period.id === ola.id).status, "tom");
  assert.equal(periodIsEmpty(state, state.periods["fugl_2026-11-27"]), false);
});

test("felles oppgave som er tatt, ødelegger ikke søskenets uke eller penger", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  toggleInstance(state, find(state, "ola", shared.id, "2026-11-27").id, "2026-12-02");
  for (const item of state.instances.filter((row) => row.periodId === "fugl_2026-11-27" && row.status === "open")) {
    toggleInstance(state, item.id, "2026-12-02");
  }
  assert.equal(submitWeek(state, "fugl_2026-11-27", "2026-12-02").ok, true);
  assert.equal(find(state, "fugl", shared.id, "2026-11-27").status, "taken");
  const payout = approvePending(state, "fugl_2026-11-27", "2026-12-02", "2026-12-02T18:00:00Z").payout;
  assert.equal(payout.childId, "fugl");
  assert.equal(payout.choreKr, 370);
  assert.equal(streakInfo(state, "2026-12-02", "fugl").streak, 1);
  assert.equal(stats(state, "fugl").earned, 420);
  assert.equal(stats(state, "ola").earned, 0);
  // Ola sender inn søppelet og får betalt, med sin egen bonus.
  assert.equal(submitWeek(state, "ola_2026-11-27", "2026-12-03").ok, true);
  const olaPay = approvePending(state, "ola_2026-11-27", "2026-12-03", "2026-12-03T18:00:00Z").payout;
  assert.equal(olaPay.choreKr, 30);
  assert.equal(olaPay.bonusKr, 20);
  assert.equal(stats(state, "ola").earned, 50);
  assert.equal(bonusProgress(state, state.periods["ola_2026-11-27"]).amount, 20);
});

test("en uke med bare oppgaver søsken har tatt, er ikke en hel uke", () => {
  const state = family();
  state.chores = [];
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  toggleInstance(state, find(state, "ola", shared.id, "2026-11-27").id, "2026-12-02");
  materialize(state, "2026-12-05");
  assert.equal(streakInfo(state, "2026-12-05", "fugl").completedWeeks, 0);
});

test("felles oppgave som allerede er tatt, kommer inn som tatt i en ny uke", () => {
  const state = family("2026-11-28");
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-11-27");
  toggleInstance(state, find(state, "fugl", shared.id, "2026-11-27").id, "2026-11-27");
  materialize(state, "2026-11-28");
  const ola = find(state, "ola", shared.id, "2026-11-28");
  assert.equal(ola.status, "taken");
  assert.equal(ola.takenBy, "fugl");
});

test("en avslått felles oppgave åpnes igjen i åpen uke, men ikke når uken er stengt", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  toggleInstance(state, ola.id, "2026-12-02");
  toggleInstance(state, find(state, "fugl", "bad", "2026-11-27").id, "2026-12-02");
  submitWeek(state, "fugl_2026-11-27", "2026-12-02");
  toggleInstance(state, ola.id, "2026-12-02");
  assert.equal(fugl.status, "open", "Fugls uke er fortsatt åpen etter delvis innsending");
  toggleInstance(state, ola.id, "2026-12-02");
  state.periods["fugl_2026-11-27"].closed = true;
  toggleInstance(state, ola.id, "2026-12-02");
  assert.equal(fugl.status, "taken");
});

test("felles oppgave kan ikke være eget område eller et valg", () => {
  const state = family();
  assert.equal(upsertChore(state, { title: "Rommet", amountKr: 10, childId: null, egetOmrade: true }).ok, false);
  assert.equal(upsertChore(state, { title: "Vindu", amountKr: 10, childId: null, choiceGroup: "Ekstra" }).ok, false);
  assert.equal(upsertChore(state, { title: "Vindu", amountKr: 10, childId: "ola", choiceGroup: "Ekstra" }).ok, true);
});

test("flyttes en oppgave til et annet barn, forsvinner den fra den åpne uken", () => {
  const state = materialize(family(), "2026-12-02");
  const bath = state.chores.find((chore) => chore.id === "bad");
  upsertChore(state, { ...bath, childId: "ola" });
  assert.equal(find(state, "fugl", "bad", "2026-11-27"), undefined);
  materialize(state, "2026-12-02");
  assert.equal(find(state, "ola", "bad", "2026-11-27").status, "open");
  // Felles: begge får den, og den som tar den først, vinner.
  upsertChore(state, { ...state.chores.find((chore) => chore.id === "bad"), childId: null });
  materialize(state, "2026-12-02");
  assert.equal(find(state, "fugl", "bad", "2026-11-27").shared, true);
  assert.equal(find(state, "ola", "bad", "2026-11-27").shared, true);
});

test("hverdagsplikter hukes av per barn", () => {
  const state = family();
  const duty = upsertDuty(state, { title: "Re opp sengen" }).duty;
  const own = upsertDuty(state, { title: "Mate katten", childId: "ola" }).duty;
  assert.equal(duty.childId, null);
  assert.equal(own.childId, "ola");
  toggleDuty(state, duty.id, "2026-12-02", "ola");
  assert.equal(dutyDone(state, "ola", "2026-12-02", duty.id), true);
  assert.equal(dutyDone(state, "fugl", "2026-12-02", duty.id), false);
});

test("påminnelse per barn med egen logg", () => {
  const state = materialize(family(), "2026-12-01");
  upsertChore(state, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  materialize(state, "2026-12-01");
  const ola = reminderPlan(state, "ola", "2026-12-01", 18, 2);
  assert.equal(ola.send, true);
  assert.equal(ola.childId, "ola");
  assert.equal("topics" in ola, false, "ntfy er fjernet fra 1.29.0");
  assert.match(ola.body, /Hei Ola!/);
  assert.equal(ola.openCount, 1);
  markReminded(state, "ola", "2026-12-01");
  assert.equal(reminderPlan(state, "ola", "2026-12-01", 19, 2).reason, "allerede-sendt");
  assert.equal(reminderPlan(state, "fugl", "2026-12-01", 19, 2).send, true);
  assert.equal(reminderPlan(state, "ukjent", "2026-12-01", 19, 2).reason, "ukjent-barn");
});

test("nye barn har bonus av, og en lagret bonus endres bare når forelderen velger det", () => {
  const state = blankState("2026-12-14");
  const newChild = upsertChild(state, { name: "Lise", bonusEnabled: false }).child;
  assert.deepEqual([newChild.bonusAmount, newChild.bonusChores], [0, 0]);
  const defaultChild = upsertChild(state, { name: "Per" }).child;
  assert.deepEqual([defaultChild.bonusAmount, defaultChild.bonusChores], [0, 0]);
  const enabled = upsertChild(state, { ...newChild, bonusEnabled: true, bonusAmount: 75, bonusChores: 4 }).child;
  const renamed = upsertChild(state, { id: enabled.id, name: "Lise Marie" }).child;
  assert.deepEqual([renamed.bonusAmount, renamed.bonusChores], [75, 4]);
  const disabled = upsertChild(state, { id: enabled.id, name: renamed.name, bonusEnabled: false }).child;
  assert.deepEqual([disabled.bonusAmount, disabled.bonusChores], [0, 0]);
  const legacy = upsertChild(state, { id: disabled.id, name: disabled.name, bonusAmount: 40, bonusChores: 0 }).child;
  const kept = upsertChild(state, { id: legacy.id, name: legacy.name, bonusEnabled: false }).child;
  assert.deepEqual([kept.bonusAmount, kept.bonusChores], [40, 0]);
});

test("barnet trenger et navn, og et nytt barn får en ny id", () => {
  const state = blankState();
  assert.equal(upsertChild(state, { name: " " }).ok, false);
  const added = upsertChild(state, { name: "Mia" });
  assert.equal(added.ok, true);
  assert.notEqual(added.child.id, "fugl");
  assert.equal(added.child.position, 1);
  const renamed = upsertChild(state, { ...added.child, name: "Mia Sofie", cycleDays: 7, stayDays: 3 });
  assert.equal(renamed.child.id, added.child.id);
  assert.equal(state.children.length, 2);
  assert.equal(state.children[1].name, "Mia Sofie");
});

test("gamle data på telefonen blir Fugls, og ukene får ny id", () => {
  const legacy = {
    settings: { anchorDate: "2026-11-27", cycleDays: 14, stayDays: 7, bonusAmount: 60, bonusChores: 2, payerMode: "mor", reminderWeekday: 3, reminderHour: 19, fuglReminderWeekday: 1, fuglReminderHour: 17, ntfyNils: "n", ntfyMor: "m", ntfyFugl: "f" },
    chores: [{ id: "bad", title: "Bad", amountKr: 80, position: 0, doneCriteria: [] }],
    duties: [{ id: "seng", title: "Seng", position: 0 }],
    periods: { "2026-11-27": { id: "2026-11-27", start: "2026-11-27", end: "2026-12-04", index: 0, closed: true, picks: {}, requirements: { fixedIds: ["bad"], groups: [] } } },
    instances: [{ id: "i-2026-11-27-bad", periodId: "2026-11-27", originPeriodId: "2026-11-27", choreId: "bad", title: "Bad", amountKr: 80, status: "approved", submittedOn: "2026-12-01", doneCriteria: [], criteriaDone: [] }],
    payouts: [{ id: "pay-2026-11-27-x", periodId: "2026-11-27", amountKr: 80, payer: "mor", paid: true }],
    dutyChecks: { "2026-12-01": { seng: true } },
    reminderLog: ["2026-12-01"],
    allowedEmails: [{ email: "fugl@test.no", role: "child" }, { email: "nils@test.no", role: "parent" }],
  };
  const up = upgradeLegacyState(legacy);
  assert.equal(up.children.length, 1);
  assert.equal(up.children[0].id, "fugl");
  assert.equal(up.children[0].bonusAmount, 60);
  assert.equal(up.children[0].payerMode, "mor");
  assert.equal(up.children[0].reminderWeekday, 1);
  // Emnene for ntfy fra gamle data blir ikke med (fra 1.29.0).
  assert.equal("ntfyTopic" in up.children[0], false);
  assert.deepEqual(up.settings, { reminderWeekday: 3, reminderHour: 19 });
  assert.deepEqual(Object.keys(up.periods), ["fugl_2026-11-27"]);
  assert.equal(up.instances[0].periodId, "fugl_2026-11-27");
  assert.equal(up.instances[0].originPeriodId, "fugl_2026-11-27");
  assert.equal(up.instances[0].id, "i-2026-11-27-bad");
  assert.equal(up.payouts[0].periodId, "fugl_2026-11-27");
  assert.equal(up.payouts[0].childId, "fugl");
  assert.equal(up.chores[0].childId, "fugl");
  assert.equal(up.duties[0].childId, "fugl");
  assert.deepEqual(up.dutyChecks, { fugl: { "2026-12-01": { seng: true } } });
  assert.deepEqual(up.reminderLog, ["fugl|2026-12-01"]);
  assert.equal(up.allowedEmails[0].childId, "fugl");
  assert.equal(up.allowedEmails[1].childId, undefined);
  assert.equal(upgradeLegacyState(up), up);
});

test("forelderen flytter en oppgave forbi neste oppgave barnet ser", () => {
  const state = family();
  const first = upsertChore(state, { title: "Mate hunden", amountKr: 20, childId: "ola" }).chore;
  const second = upsertChore(state, { title: "Gå med søppel", amountKr: 20, childId: "ola" }).chore;
  const before = state.chores.find((chore) => chore.id === second.id).position;
  reorderChore(state, second.id, -1, "ola");
  const olaList = choresFor(state, "ola").sort((a, b) => a.position - b.position).map((chore) => chore.id);
  assert.ok(olaList.indexOf(second.id) < olaList.indexOf(first.id));
  assert.ok(state.chores.find((chore) => chore.id === second.id).position < before);
  const duty = upsertDuty(state, { title: "Puss tennene", childId: "ola" }).duty;
  upsertDuty(state, { title: "Re opp sengen", childId: "fugl" });
  const other = upsertDuty(state, { title: "Mate katten", childId: "ola" }).duty;
  reorderDuty(state, other.id, -1, "ola");
  const duties = state.duties.filter((item) => item.childId === "ola").sort((a, b) => a.position - b.position);
  assert.deepEqual(duties.map((item) => item.id), [other.id, duty.id]);
});

const idea = { title: "Fikse den løse knotten på skapet", problem: "Knotten faller av hver dag.", solution: "Skru den fast med skrutrekker.", priceKr: "40" };

function missionTask(state, mission) {
  return state.instances.find((item) => item.missionId === mission.id);
}

test("et anbud må ha hva, løsning og pris, men ikke problem (1.25.0)", () => {
  assert.equal(validateMission({ ...idea, title: " " }).message, "Skriv hva du vil gjøre.");
  // «Hva er galt?» er borte fra skjemaet. En eldre app sender det fortsatt, og da lagres det.
  assert.equal(validateMission({ ...idea, problem: "" }).ok, true);
  assert.equal(validateMission({ title: idea.title, solution: idea.solution, priceKr: idea.priceKr }).mission.problem, "");
  assert.equal(validateMission({ ...idea, problem: "x".repeat(501) }).ok, false);
  assert.equal(validateMission({ ...idea, solution: "" }).message, "Skriv hvordan du vil gjøre det.");
  assert.equal(validateMission({ ...idea, priceKr: "mye" }).ok, false);
  assert.equal(validateMission({ ...idea, priceKr: "0" }).ok, false);
  assert.equal(validateMission({ ...idea, title: "x".repeat(81) }).ok, false);
  assert.deepEqual(validateMission(idea).mission, {
    title: "Fikse den løse knotten på skapet",
    problem: "Knotten faller av hver dag.",
    solution: "Skru den fast med skrutrekker.",
    priceKr: 40,
  });
});

test("barnet kan ha fem anbud som venter, og kan trekke dem tilbake", () => {
  const state = family();
  for (let index = 0; index < MAX_OPEN_MISSIONS; index += 1) {
    assert.equal(proposeMission(state, "fugl", { ...idea, title: `Idé ${index}` }, `2026-12-02T1${index}:00:00Z`).ok, true);
  }
  const extra = proposeMission(state, "fugl", idea);
  assert.equal(extra.ok, false);
  assert.equal(extra.message, "Du har allerede 5 forslag som venter på svar.");
  // Søsken har sin egen grense.
  assert.equal(proposeMission(state, "ola", idea).ok, true);
  assert.equal(missionsFor(state, "fugl")[0].title, "Idé 4");
  const first = missionsFor(state, "fugl").at(-1);
  assert.equal(first.status, "proposed");
  assert.equal(withdrawMission(state, first.id).ok, true);
  assert.equal(first.status, "withdrawn");
  assert.equal(withdrawMission(state, first.id).ok, false);
  assert.equal(openMissions(state, "fugl").length, 4);
  assert.equal(proposeMission(state, "fugl", idea).ok, true);
  assert.equal(proposeMission(state, "ukjent", idea).ok, false);
});

test("godkjent oppdrag kommer i uken, gir penger og teller mot bonusen", () => {
  const state = materialize(blankState(), "2026-12-15");
  state.chores = state.chores.filter((chore) => chore.id === "bad");
  state.instances = state.instances.filter((item) => item.choreId === "bad");
  state.children[0].bonusChores = 2;
  const mission = proposeMission(state, "fugl", idea).mission;
  assert.equal(missionTask(state, mission), undefined);
  assert.equal(approveMission(state, mission.id, "2026-12-15").ok, true);
  assert.equal(mission.status, "accepted");
  assert.equal(mission.amountKr, 40);
  const item = missionTask(state, mission);
  assert.equal(item.id, `i-fugl_2026-12-11-${mission.id}`);
  assert.equal(mission.instanceId, item.id);
  assert.equal(item.periodId, "fugl_2026-12-11");
  assert.equal(item.amountKr, 40);
  assert.equal(item.choreId, null);
  assert.equal(item.instructions, "Skru den fast med skrutrekker.");
  // Kommer ikke to ganger.
  materialize(state, "2026-12-16");
  assert.equal(state.instances.filter((row) => row.missionId === mission.id).length, 1);
  assert.equal(approveMission(state, mission.id, "2026-12-16").ok, false);

  for (const row of state.instances.filter((row) => row.status === "open")) toggleInstance(state, row.id);
  assert.equal(submitWeek(state, "fugl_2026-12-11", "2026-12-16").ok, true);
  const payout = approvePending(state, "fugl_2026-12-11", "2026-12-16", "2026-12-16T18:00:00Z").payout;
  assert.equal(payout.choreKr, 120);
  assert.equal(payout.bonusKr, 50);
  assert.ok(payout.detail.some((line) => line.title === idea.title && line.amountKr === 40));
  assert.equal(streakInfo(state, "2026-12-16").streak, 1);
});

test("et oppdrag som ikke blir gjort, gir 0 kr men bryter ikke rekken", () => {
  const state = materialize(blankState(), "2026-12-15");
  const mission = proposeMission(state, "fugl", idea).mission;
  approveMission(state, mission.id, "2026-12-15");
  for (const row of state.instances.filter((row) => row.status === "open" && !row.missionId)) toggleInstance(state, row.id);
  const sent = submitWeek(state, "fugl_2026-12-11", "2026-12-16");
  assert.equal(sent.ok, true);
  assert.equal(missionTask(state, mission).status, "open", "Ekstraoppdraget står fortsatt åpent til uken er over");
  assert.equal(streakInfo(state, "2026-12-16").pendingWouldQualify, true);
  const payout = approvePending(state, "fugl_2026-12-11", "2026-12-16", "2026-12-16T18:00:00Z").payout;
  assert.equal(payout.choreKr, 370);
  assert.equal(streakInfo(state, "2026-12-16").streak, 1);
  // Et ugjort oppdrag stenges ved ukeslutt og kommer ikke tilbake neste uke.
  materialize(state, "2026-12-26");
  assert.equal(missionTask(state, mission).status, "missed");
  assert.equal(state.instances.filter((row) => row.missionId === mission.id).length, 1);
});

test("en uke med bare et oppdrag er ikke en hel uke", () => {
  const state = materialize(blankState(), "2026-12-15");
  state.chores = [];
  state.instances = [];
  const mission = proposeMission(state, "fugl", idea).mission;
  approveMission(state, mission.id, "2026-12-15");
  toggleInstance(state, missionTask(state, mission).id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-16");
  approvePending(state, "fugl_2026-12-11", "2026-12-16", "2026-12-16T18:00:00Z");
  assert.equal(streakInfo(state, "2026-12-16").completedWeeks, 0);
  assert.equal(stats(state).earned, 40);
});

test("godkjent når barnet ikke er her, venter til neste uke; etter delvis innsending kommer oppdrag inn i uken", () => {
  const state = materialize(blankState(), "2026-12-20");
  const away = proposeMission(state, "fugl", idea).mission;
  approveMission(state, away.id, "2026-12-20");
  assert.equal(away.instanceId, null);
  materialize(state, "2026-12-24");
  assert.equal(away.instanceId, null);
  materialize(state, "2026-12-25");
  assert.equal(away.instanceId, "i-fugl_2026-12-25-" + away.id);
  assert.equal(missionTask(state, away).status, "open");

  toggleInstance(state, task(state, "bad", "fugl_2026-12-25").id);
  submitWeek(state, "fugl_2026-12-25", "2026-12-26");
  const midweek = proposeMission(state, "fugl", { ...idea, title: "Rydde boden" }).mission;
  approveMission(state, midweek.id, "2026-12-27");
  assert.equal(midweek.instanceId, "i-fugl_2026-12-25-" + midweek.id);
});

test("motbud: barnet må si ja før oppdraget starter", () => {
  const state = materialize(blankState(), "2026-12-15");
  const mission = proposeMission(state, "fugl", idea).mission;
  assert.equal(counterMission(state, mission.id, "40", "").message, "Prisen er den samme som barnet foreslo. Velg «Godta forslag».");
  assert.equal(counterMission(state, mission.id, "null", "").ok, false);
  assert.equal(counterMission(state, mission.id, "25", "Det tar fem minutter.").ok, true);
  assert.equal(mission.status, "countered");
  assert.equal(mission.offerKr, 25);
  assert.equal(mission.parentNote, "Det tar fem minutter.");
  assert.equal(missionTask(state, mission), undefined);
  assert.equal(approveMission(state, mission.id, "2026-12-15").ok, false);
  assert.equal(answerOffer(state, mission.id, true, "2026-12-15").ok, true);
  assert.equal(mission.status, "accepted");
  assert.equal(mission.amountKr, 25);
  assert.equal(missionTask(state, mission).amountKr, 25);
  assert.equal(answerOffer(state, mission.id, true, "2026-12-15").ok, false);

  const other = proposeMission(state, "fugl", { ...idea, title: "Vaske bilen" }).mission;
  counterMission(state, other.id, 100, null);
  assert.equal(other.parentNote, null);
  assert.equal(answerOffer(state, other.id, false, "2026-12-15").ok, true);
  assert.equal(other.status, "withdrawn");
  assert.equal(missionTask(state, other), undefined);
});

test("avslag må ha en beskjed", () => {
  const state = materialize(blankState(), "2026-12-15");
  const mission = proposeMission(state, "fugl", idea).mission;
  assert.equal(rejectMission(state, mission.id, " ").message, "Skriv en kort beskjed om hvorfor.");
  assert.equal(rejectMission(state, mission.id, "Nils fikser den i helgen.").ok, true);
  assert.equal(mission.status, "rejected");
  assert.equal(mission.parentNote, "Nils fikser den i helgen.");
  assert.equal(openMissions(state, "fugl").length, 0);
  assert.equal(rejectMission(state, mission.id, "Igjen.").ok, false);
});

test("forelder kan avlyse et godkjent oppdrag til det er sendt inn", () => {
  const state = materialize(blankState(), "2026-12-15");
  const mission = proposeMission(state, "fugl", idea).mission;
  approveMission(state, mission.id, "2026-12-15");
  assert.equal(cancelMission(state, mission.id).ok, true);
  assert.equal(missionTask(state, mission), undefined);
  assert.equal(mission.status, "rejected");
  assert.equal(mission.parentNote, "Avlyst.");
  materialize(state, "2026-12-16");
  assert.equal(missionTask(state, mission), undefined);

  const done = proposeMission(state, "fugl", { ...idea, title: "Vaske bilen" }).mission;
  approveMission(state, done.id, "2026-12-16");
  toggleInstance(state, missionTask(state, done).id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-16");
  assert.equal(cancelMission(state, done.id).message, "Ekstraoppgaven er allerede sendt inn eller stengt.");
  assert.equal(cancelMission(state, mission.id).ok, false);
});

test("et nytt barn med første uke i fortiden får ikke uker som aldri fantes", () => {
  const state = materialize(family("2026-09-04"), "2026-12-08");
  upsertChore(state, { title: "Rydd rommet", amountKr: 30, childId: "ola" });
  materialize(state, "2026-12-08");
  const olas = Object.values(state.periods).filter((period) => period.childId === "ola");
  assert.deepEqual(olas, []);
  assert.equal(state.instances.some((item) => item.childId === "ola" && item.status === "missed"), false);
  // Neste uke lages som vanlig når den starter.
  materialize(state, "2026-12-11");
  const ids = Object.keys(state.periods).filter((id) => id.startsWith("ola_")).sort();
  assert.equal(ids[0], "ola_2026-12-11");
  assert.equal(streakInfo(state, "2026-12-11", "ola").streak, 0);
});

test("en uke fra før startdatoen ble flyttet, stenges når den er over", () => {
  const state = materialize(family(), "2026-12-02");
  assert.equal(state.periods["ola_2026-11-27"].closed, false);
  upsertChild(state, { ...state.children.find((child) => child.id === "ola"), anchorDate: "2026-11-20" });
  materialize(state, "2026-12-02");
  // Ingen gamle uker fra den nye datoen.
  assert.equal(state.periods["ola_2026-11-20"], undefined);
  materialize(state, "2026-12-05");
  assert.equal(state.periods["ola_2026-11-27"].closed, true);
  assert.ok(state.instances.filter((item) => item.periodId === "ola_2026-11-27").every((item) => item.status === "missed"));
});

test("antallet i en valggruppe er det samme som i databasen", () => {
  const chores = [
    { id: "a", active: true, choiceGroup: "Kjøkken", choicePick: 2, position: 0 },
    { id: "b", active: true, choiceGroup: "Kjøkken", choicePick: 1, position: 1 },
    { id: "c", active: true, choiceGroup: "Kjøkken", choicePick: 3, position: 2 },
    { id: "d", active: true, choiceGroup: "Ute", choicePick: null, position: 3 },
    { id: "e", active: true, choiceGroup: "Ute", choicePick: null, position: 4 },
  ];
  const groups = groupsOf(chores);
  // Databasen bruker min(choice_pick), og 1 når ingen har et tall.
  assert.equal(groups.find((group) => group.name === "Kjøkken").pick, 1);
  assert.equal(groups.find((group) => group.name === "Ute").pick, 1);
  assert.equal(groupsOf([chores[0], chores[2]])[0].pick, 2);
});

test("antallet som lagres, gjelder hele gruppen til barnet", () => {
  const state = family();
  upsertChore(state, { id: "a", title: "Tørk støv", amountKr: 20, childId: "fugl", choiceGroup: "Kjøkken", choicePick: 1 });
  upsertChore(state, { id: "b", title: "Vask gulvet", amountKr: 20, childId: "fugl", choiceGroup: "Kjøkken", choicePick: 1 });
  upsertChore(state, { id: "c", title: "Tøm oppvasken", amountKr: 20, childId: "fugl", choiceGroup: "Kjøkken", choicePick: 1 });
  upsertChore(state, { id: "o", title: "Olas kjøkken", amountKr: 20, childId: "ola", choiceGroup: "Kjøkken", choicePick: 1 });
  upsertChore(state, { ...state.chores.find((chore) => chore.id === "b"), choicePick: 2 });
  assert.deepEqual(["a", "b", "c"].map((id) => state.chores.find((chore) => chore.id === id).choicePick), [2, 2, 2]);
  assert.equal(state.chores.find((chore) => chore.id === "o").choicePick, 1);
  assert.equal(groupsOf(choresFor(state, "fugl")).find((group) => group.name === "Kjøkken").pick, 2);
});

test("en felles oppgave som blir ferdig fordi et kriterium fjernes, går til bare ett barn", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Rydd stua", amountKr: 30, childId: null, doneCriteria: ["Puter", "Gulv"] }).chore;
  materialize(state, "2026-12-02");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  toggleCriterion(state, fugl.id, "Puter", "2026-12-02");
  toggleCriterion(state, ola.id, "Puter", "2026-12-02");
  upsertChore(state, { ...shared, doneCriteria: ["Puter"] });
  const both = [fugl, ola];
  assert.equal(both.filter((item) => item.checked && item.status === "open").length, 1);
  const taken = both.find((item) => item.status === "taken");
  assert.ok(taken);
  assert.equal(taken.checked, false);
  assert.equal(taken.takenBy, both.find((item) => item.checked).childId);
});

test("et søsken som alt har tatt en felles oppgave, beholder den når et kriterium fjernes", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Rydd stua", amountKr: 30, childId: null, doneCriteria: ["Puter", "Gulv"] }).chore;
  materialize(state, "2026-12-02");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  // Ola gjør begge punktene og tar oppgaven. Fugl rakk bare ett punkt.
  toggleCriterion(state, ola.id, "Puter", "2026-12-02");
  toggleCriterion(state, ola.id, "Gulv", "2026-12-02");
  assert.equal(fugl.status, "taken");
  upsertChore(state, { ...shared, doneCriteria: ["Puter"] });
  assert.equal(ola.checked, true);
  assert.equal(ola.status, "open");
  assert.equal(fugl.status, "taken");
  assert.equal(fugl.takenBy, "ola");
});

test("appen gjetter et ikon fra navnet, og forelderens valg vinner", () => {
  assert.equal(guessIcon("Vask badet oppe"), "🛁");
  assert.equal(guessIcon("Ta ut av oppvaskmaskin"), "🍽️");
  assert.equal(guessIcon("Brett klær"), "👕");
  assert.equal(guessIcon("Hjelp til med middag"), "🍳");
  assert.equal(guessIcon("Vask og rydd skogangen"), "👟");
  assert.equal(guessIcon("Tøm søppel"), "🗑️");
  assert.equal(guessIcon("Vask do"), "🚽");
  assert.equal(guessIcon("Noe helt annet"), "⭐");
  assert.equal(guessIcon(""), "⭐");
  for (const chore of blankState().chores) assert.ok(CHORE_ICONS.includes(choreIcon(chore)), chore.title);

  const state = blankState();
  const saved = upsertChore(state, { title: "Vask badet nede", amountKr: 60, childId: "fugl", icon: "🧽" });
  assert.equal(saved.ok, true);
  assert.equal(saved.chore.icon, "🧽");
  assert.equal(choreIcon(saved.chore), "🧽");
  assert.equal(upsertChore(state, { ...saved.chore, amountKr: 60, icon: "<b>" }).chore.icon, null);
  assert.equal(choreIcon(state.chores.find((chore) => chore.id === saved.chore.id)), "🛁");
  assert.equal(upsertChore(state, { ...saved.chore, amountKr: 60, icon: "" }).chore.icon, null);
});

test("oppgaven i uken har oppgavens ikon, og et oppdrag har lyspæren", () => {
  const state = materialize(blankState(), "2026-12-15");
  const chore = state.chores.find((item) => item.id === "bad");
  chore.icon = "🧹";
  assert.equal(instanceIcon(state, task(state, "bad")), "🧹");
  assert.equal(instanceIcon(state, { title: "Brett klær", choreId: "borte" }), "👕");
  const mission = proposeMission(state, "fugl", idea).mission;
  approveMission(state, mission.id, "2026-12-15");
  assert.equal(instanceIcon(state, missionTask(state, mission)), MISSION_ICON);
});

test("lommeboken viser til gode, denne uken, måneden og totalt", () => {
  const state = materialize(blankState(), "2026-12-15");
  const empty = walletFor(state, "fugl", "2026-12-15");
  assert.deepEqual(
    { owed: empty.owed, earned: empty.earned, weekKr: empty.weekKr, monthKr: empty.monthKr, pendingKr: empty.pendingKr },
    { owed: 0, earned: 0, weekKr: 0, monthKr: 0, pendingKr: 0 },
  );
  assert.equal(empty.weekLabel, "denne uken");
  assert.equal(empty.monthLabel, "i desember");

  // En gammel utbetaling fra november, som er betalt.
  state.payouts.push({ id: "gammel", childId: "fugl", periodId: "fugl_2026-11-13", amountKr: 100, bonusKr: 0, payer: "mor", paid: true, paidAt: "2026-11-20T10:00:00Z", createdAt: "2026-11-19T18:00:00Z", detail: [] });
  toggleInstance(state, task(state, "bad").id);
  assert.equal(submitWeek(state, "fugl_2026-12-11", "2026-12-15").ok, true);
  assert.equal(walletFor(state, "fugl", "2026-12-15").pendingKr, 80);
  approvePending(state, "fugl_2026-12-11", "2026-12-15", "2026-12-15T18:00:00Z");

  const wallet = walletFor(state, "fugl", "2026-12-15");
  assert.equal(wallet.owed, 80);
  assert.equal(wallet.paid, 100);
  assert.equal(wallet.earned, 180);
  assert.equal(wallet.pendingKr, 0);
  assert.equal(wallet.weekKr, 80);
  assert.equal(wallet.monthKr, 80);
  assert.deepEqual(wallet.payouts.map((item) => item.id), [wallet.payouts[0].id, "gammel"]);
  assert.equal(walletFor(state, "fugl", "2026-11-25").monthLabel, "i november");
  assert.equal(walletFor(state, "fugl", "2026-11-25").monthKr, 100);

  // Godkjent rett før midnatt i Norge teller i den norske måneden.
  state.payouts.push({ id: "nyttår", childId: "fugl", periodId: "fugl_2026-12-25", amountKr: 30, bonusKr: 0, payer: "mor", paid: false, paidAt: null, createdAt: "2026-12-31T23:30:00Z", detail: [] });
  assert.equal(walletFor(state, "fugl", "2027-01-02").monthKr, 30);
  assert.equal(walletFor(state, "fugl", "2026-12-31").monthKr, 80);
});

test("lommeboken sier «forrige uke» når barnet ikke er her", () => {
  const state = materialize(blankState(), "2026-12-15");
  assert.equal(isHere("2026-12-20", state.children[0]), false);
  assert.equal(walletFor(state, "fugl", "2026-12-18").weekLabel, "denne uken");
  assert.equal(walletFor(state, "fugl", "2026-12-20").weekLabel, "forrige uke");
  assert.equal(walletFor(state, "fugl", "2026-12-25").weekLabel, "denne uken");
});

test("betaleren er en av familiens voksne, fast eller etter tur", () => {
  const twoAdults = [{ id: "nils", name: "Nils" }, { id: "mor", name: "Mamma" }];
  const weeks = [0, 1, 2, 3].map((index) => ({ index }));
  const who = (mode, adults = twoAdults) => weeks.map((period) => payerFor(period, { payerMode: mode }, adults));
  assert.deepEqual(who("nils"), ["nils", "nils", "nils", "nils"]);
  assert.deepEqual(who("mor"), ["mor", "mor", "mor", "mor"]);
  assert.deepEqual(who("alternate_nils"), ["nils", "mor", "nils", "mor"]);
  assert.deepEqual(who("alternate_mor"), ["mor", "nils", "mor", "nils"]);
  const three = [{ id: "a", name: "Anne" }, { id: "b", name: "Bo" }, { id: "c", name: "Cato" }];
  assert.deepEqual(who("alternate_b", three), ["b", "c", "a", "b"]);
  // En voksen som ikke finnes, blir den første. En annen familie har ikke Nils.
  assert.deepEqual(who("nils", three), ["a", "a", "a", "a"]);
  assert.equal(payerFor({ index: 0, payerOverride: "c" }, { payerMode: "a" }, three), "c");
  assert.equal(payerFor({ index: 0, payerOverride: "x" }, { payerMode: "a" }, three), "a");
  assert.equal(payerName("c", three), "Cato");
  assert.equal(payerName("mor", []), "Mamma");
  assert.deepEqual(payerModes(twoAdults).map((mode) => mode.label), ["Alltid Nils", "Alltid Mamma", "Annenhver, Nils først", "Annenhver, Mamma først"]);
  assert.equal(payerModes(three).at(-1).label, "Etter tur, Cato først");
  assert.deepEqual(payerModes([{ id: "a", name: "Anne" }]).map((mode) => mode.value), ["a"]);
});

test("familien har navn og voksne, og en voksen som har betalt, kan ikke fjernes", () => {
  const state = materialize(blankState(), "2026-12-02");
  assert.equal(homeName(state), "Mamma og Nils");
  assert.equal(homeName({ familyName: " " }), "familien");
  assert.equal(updateFamily(state, { name: " " }).ok, false);
  assert.equal(updateFamily(state, { name: "Hjemme", adults: [{ id: "mor", name: "" }] }).ok, false);
  assert.equal(state.familyName, "Mamma og Nils", "en feil endrer ingenting");
  const added = updateFamily(state, { name: "Hjemme", adults: [{ id: "mor", ntfyTopic: " emne-m " }], newAdult: "Bestemor" });
  assert.equal(added.ok, false);
  assert.equal(updateFamily(state, { name: "Hjemme" }).ok, true);
  state.adults.push({ id: "bestemor", name: "Bestemor", position: 2 });
  assert.equal(state.familyName, "Hjemme");
  assert.deepEqual(state.adults.map((adult) => adult.name), ["Nils", "Mamma", "Bestemor"]);
  assert.match(state.adults[2].id, /^[a-z0-9][a-z0-9-]{0,39}$/);
  assert.equal(state.adults.some((adult) => "ntfyTopic" in adult), false, "et gammelt emne lagres ikke");

  const bestemor = state.adults[2].id;
  const fugl = state.children[0];
  fugl.payerMode = `alternate_${bestemor}`;
  assert.match(removeAdult(state, bestemor).message, /betaler for Fugl/);
  fugl.payerMode = "nils";
  const period = Object.values(state.periods)[0];
  setPayerOverride(state, period.id, bestemor);
  assert.equal(period.payerOverride, bestemor);
  setPayerOverride(state, period.id, "ukjent");
  assert.equal(period.payerOverride, null);
  setPayerOverride(state, period.id, bestemor);
  assert.equal(removeAdult(state, bestemor).ok, false, "ukens valg må beholdes");
  setPayerOverride(state, period.id, null);
  assert.equal(removeAdult(state, bestemor).ok, true);
  state.payouts.push({ id: "pay-x", periodId: period.id, payer: "mor", amountKr: 10 });
  assert.match(removeAdult(state, "mor").message, /står på utbetalinger/);
  assert.match(removeAdult(state, "nils").message, /betaler for Fugl/);
  fugl.payerMode = "mor";
  assert.equal(removeAdult(state, "nils").ok, true);
  assert.match(removeAdult(state, "mor").message, /minst én voksen/);
});

test("dager uten betaling regnes i norsk tid fra godkjenningen", () => {
  assert.equal(PAY_LATE_DAYS, 1);
  assert.equal(unpaidLabel(1), "Ubetalt i 1 dag");
  assert.equal(unpaidLabel(4), "Ubetalt i 4 dager");
  // 22:30 UTC er 23:30 i Oslo samme dag. 23:30 UTC er neste dag i Oslo.
  assert.equal(unpaidDays({ createdAt: "2026-12-11T22:30:00Z", paid: false }, "2026-12-15"), 4);
  assert.equal(unpaidDays({ createdAt: "2026-12-11T23:30:00Z", paid: false }, "2026-12-15"), 3);
  assert.equal(unpaidDays({ createdAt: "2026-12-15T08:00:00Z", paid: false }, "2026-12-15"), 0);
  assert.equal(unpaidDays({ createdAt: "2026-12-11T08:00:00Z", paid: true }, "2026-12-15"), null);
  assert.equal(unpaidDays({ createdAt: "ikke en dato", paid: false }, "2026-12-15"), null);
});

function payState() {
  const state = blankState();
  state.children.push({ ...state.children[0], id: "ola", name: "Ola", position: 1 });
  const payout = (id, childId, payer, amountKr, createdAt, paid = false) =>
    ({ id, childId, payer, amountKr, createdAt, paid, periodId: `${childId}_x`, bonusKr: 0, choreKr: amountKr, detail: [] });
  state.payouts = [
    payout("p-1", "fugl", "nils", 140, "2026-12-14T17:00:00Z"),
    payout("p-2", "ola", "nils", 90, "2026-12-13T12:00:00Z"),
    payout("p-3", "fugl", "nils", 30, "2026-12-15T08:00:00Z"),
    payout("p-4", "fugl", "mor", 50, "2026-12-10T12:00:00Z"),
    payout("p-5", "fugl", "nils", 70, "2026-12-01T12:00:00Z", true),
  ];
  return state;
}

test("påminnelsen om betaling kommer dagen etter godkjenningen, på familiens tid, og sier hvem som betaler", () => {
  const state = payState();
  // Familiens tid er 18. Før og etter vinduet sendes ingenting.
  assert.deepEqual(payerReminders(state, "2026-12-15", 17), []);
  assert.deepEqual(payerReminders(state, "2026-12-15", 21), []);
  const plans = payerReminders(state, "2026-12-15", 18);
  const nils = plans.find((plan) => plan.payer === "nils");
  // p-3 er godkjent i dag og p-5 er betalt. Eldste først.
  assert.deepEqual(nils.payoutIds, ["p-2", "p-1"]);
  assert.equal(nils.title, "Ukelønn som ikke er betalt");
  // Varselet går til alle de voksne (fra 1.32.0), så det sier hvem som skal betale.
  assert.equal(nils.body, "Ola venter på 90 kr og Fugl på 140 kr. Nils skal betale. Trykk «Marker som betalt» i appen når pengene er sendt.");
  const mor = plans.find((plan) => plan.payer === "mor");
  assert.deepEqual(mor.payoutIds, ["p-4"]);
  assert.equal(mor.body, "Fugl venter på 50 kr. Mamma skal betale. Trykk «Marker som betalt» i appen når pengene er sendt.");
  // Med bare én voksen trengs ikke navnet.
  state.adults = [{ id: "nils", name: "Nils", position: 0 }];
  assert.equal(payerReminders(state, "2026-12-15", 18).find((plan) => plan.payer === "mor").body,
    "Fugl venter på 50 kr. Trykk «Marker som betalt» i appen når pengene er sendt.");
});

test("påminnelsen om betaling kommer bare én gang per utbetaling", () => {
  const state = payState();
  const plans = payerReminders(state, "2026-12-15", 19, ["p-2", "p-4"]);
  assert.deepEqual(plans.map((plan) => plan.payoutIds), [["p-1"]]);
  assert.deepEqual(payerReminders(state, "2026-12-15", 18, ["p-1", "p-2", "p-4"]), []);
  // Tre barn gir en liste med komma og «og».
  state.children.push({ ...state.children[0], id: "mia", name: "Mia", position: 2 });
  state.payouts.push({ ...state.payouts[0], id: "p-6", childId: "mia", amountKr: 20, createdAt: "2026-12-14T09:00:00Z" });
  assert.match(payerReminders(state, "2026-12-15", 18).find((plan) => plan.payer === "nils").body, /^Ola venter på 90 kr, Mia på 20 kr og Fugl på 140 kr\./);
});

test("«Det jeg har fått til» viser hver uke som er godkjent, med oppgavene, beløpet og takken", () => {
  const state = materialize(blankState(), "2026-12-15");
  const period = state.periods["fugl_2026-12-11"];
  const week = state.instances.filter((item) => item.periodId === period.id);
  toggleInstance(state, week[0].id);
  toggleInstance(state, week[1].id);
  submitWeek(state, period.id, "2026-12-15");
  const approved = approvePending(state, period.id, "2026-12-15", "2026-12-15T18:00:00Z", "Godt jobbet!");
  const [first] = weeksAchieved(state, "fugl");
  assert.equal(first.periodId, period.id);
  assert.equal(first.count, 2);
  assert.equal(first.titles.length, 2);
  assert.equal(first.amountKr, approved.payout.amountKr);
  assert.deepEqual(first.thanks, ["Godt jobbet!"]);
  assert.equal(first.paid, false);
  markPaid(state, approved.payout.id);
  assert.equal(weeksAchieved(state, "fugl")[0].paid, true);
  assert.deepEqual(weeksAchieved(state, "ola"), []);
  assert.equal(WEEKS_SHOWN, 8);
});

test("sparemålet teller det barnet har tjent siden målet ble satt", () => {
  const state = payState();
  state.payouts.push({ ...state.payouts[0], id: "p-før", amountKr: 999, createdAt: "2026-12-01T10:00:00Z" });
  assert.equal(goalProgress(state, "fugl"), null);
  const made = setGoal(state, "fugl", { title: "  Sykkel ", targetKr: "500" }, "2026-12-12T10:00:00Z");
  assert.equal(made.ok, true);
  assert.equal(made.created, true);
  assert.equal(made.goal.title, "Sykkel");
  // p-1 (140 kr, 14. des) og p-3 (30 kr, 15. des) teller. p-4 (10. des), p-5 og p-før er fra før målet.
  // Om utbetalingen er betalt, spiller ingen rolle. Det Ola har tjent, teller ikke.
  let progress = goalProgress(state, "fugl");
  assert.equal(progress.earnedKr, 170);
  assert.equal(progress.leftKr, 330);
  assert.equal(progress.percent, 34);
  assert.equal(progress.reached, false);
  // Tid fra databasen har et annet format enn tid fra telefonen.
  state.payouts.push({ ...state.payouts[0], id: "p-db", amountKr: 400, createdAt: "2026-12-12T10:00:00.123456+00:00" });
  progress = goalProgress(state, "fugl");
  assert.equal(progress.earnedKr, 570);
  assert.equal(progress.leftKr, 0);
  assert.equal(progress.percent, 100);
  assert.equal(progress.reached, true);
});

test("endres målet, teller det fortsatt fra da det ble satt, og et nytt mål starter på null", () => {
  const state = payState();
  setGoal(state, "fugl", { title: "Sykkel", targetKr: 500 }, "2026-12-12T10:00:00Z");
  const changed = setGoal(state, "fugl", { title: "Ny sykkel", targetKr: "1 000 kr" }, "2026-12-20T10:00:00Z");
  assert.equal(changed.created, false);
  assert.equal(changed.goal.startedAt, "2026-12-12T10:00:00Z");
  assert.equal(goalProgress(state, "fugl").goal.targetKr, 1000);
  assert.equal(goalProgress(state, "fugl").earnedKr, 170);
  assert.equal(state.goals.length, 1);
  assert.equal(endGoal(state, "fugl", "2026-12-21T10:00:00Z").ok, true);
  assert.equal(activeGoal(state, "fugl"), null);
  assert.equal(endGoal(state, "fugl").ok, false);
  setGoal(state, "fugl", { title: "Fotball", targetKr: 300 }, "2026-12-21T10:00:00Z");
  assert.equal(state.goals.length, 2);
  assert.equal(goalProgress(state, "fugl").earnedKr, 0);
  // Ola har sitt eget mål.
  assert.equal(goalProgress(state, "ola"), null);
  assert.equal(setGoal(state, "ingen", { title: "x", targetKr: 1 }).ok, false);
});

test("sparemålet trenger et navn og et helt beløp", () => {
  assert.equal(validateGoal({ title: "", targetKr: 100 }).message, "Skriv hva du sparer til.");
  assert.equal(validateGoal({ title: "x".repeat(41), targetKr: 100 }).message, "Navnet på målet kan ha 40 tegn.");
  for (const bad of ["", "0", "mye", "12,5", "-5", String(GOAL_MAX_KR + 1)]) {
    assert.equal(validateGoal({ title: "Sykkel", targetKr: bad }).ok, false, bad);
  }
  assert.deepEqual(validateGoal({ title: "Sykkel", targetKr: "50 000" }).goal, { title: "Sykkel", targetKr: 50000, startKr: 0 });
  assert.deepEqual(validateGoal({ title: "Sykkel", targetKr: 500, startKr: " 250 kr " }).goal, { title: "Sykkel", targetKr: 500, startKr: 250 });
  assert.deepEqual(validateGoal({ title: "Sykkel", targetKr: 500, startKr: "" }).goal, { title: "Sykkel", targetKr: 500, startKr: 0 });
  for (const badStart of ["-1", "mye", "12,5", String(GOAL_MAX_KR + 1)]) {
    const res = validateGoal({ title: "Sykkel", targetKr: 500, startKr: badStart });
    assert.equal(res.ok, false, badStart);
    assert.equal(res.field, "startKr");
  }
});

test("sparemål med allerede spart beløp og historikk for nådde sparemål (1.72.0)", () => {
  const state = payState();
  // p-1 (140 kr, 14. des) og p-3 (30 kr, 15. des) = 170 kr tjent etter 12. des.
  setGoal(state, "fugl", { title: "Sykkel", targetKr: 500, startKr: 200 }, "2026-12-12T10:00:00Z");
  let progress = goalProgress(state, "fugl");
  assert.equal(progress.startKr, 200);
  assert.equal(progress.fromChoresKr, 170);
  assert.equal(progress.earnedKr, 370);
  assert.equal(progress.leftKr, 130);
  assert.equal(progress.percent, 74);
  assert.equal(progress.reached, false);

  // Oppdatering uten startKr beholder startKr.
  setGoal(state, "fugl", { title: "Ny sykkel", targetKr: 500 }, "2026-12-15T12:00:00Z");
  assert.equal(goalProgress(state, "fugl").startKr, 200);

  // Oppdatering av startKr (f.eks. bursdagspenger) gjør at målet nås.
  setGoal(state, "fugl", { title: "Ny sykkel", targetKr: 500, startKr: 350 }, "2026-12-16T10:00:00Z");
  progress = goalProgress(state, "fugl");
  assert.equal(progress.earnedKr, 520);
  assert.equal(progress.reached, true);

  // Når et nådd mål avsluttes, havner det i achievedGoals.
  endGoal(state, "fugl", "2026-12-16T12:00:00Z");
  assert.equal(activeGoal(state, "fugl"), null);

  // Et avbrutt mål som IKKE ble nådd skal ikke inn i achievedGoals.
  setGoal(state, "fugl", { title: "Avbrutt mål", targetKr: 1000, startKr: 100 }, "2026-12-17T10:00:00Z");
  endGoal(state, "fugl", "2026-12-17T12:00:00Z");

  // Et nyere nådd mål (med bare bursdagspenger) skal komme øverst, og senere utbetalinger skal ikke telle på eldre mål.
  setGoal(state, "fugl", { title: "Fotball", targetKr: 300, startKr: 300 }, "2026-12-18T10:00:00Z");
  endGoal(state, "fugl", "2026-12-18T12:00:00Z");
  state.payouts.push({ ...state.payouts[0], id: "p-senere", amountKr: 900, createdAt: "2026-12-20T10:00:00Z" });

  const done = achievedGoals(state, "fugl");
  assert.deepEqual(done.map((item) => item.goal.title), ["Fotball", "Ny sykkel"]);
  assert.equal(done[1].earnedKr, 520);
  assert.deepEqual(achievedGoals(state, "ola"), []);
});

test("grensene mot misbruk gjelder lengde og antall, og er de samme som i databasen", () => {
  const state = blankState();
  const child = state.children[0].id;
  const chore = (input) => upsertChore(state, { amountKr: 10, childId: child, ...input });
  assert.equal(chore({ title: "a".repeat(81) }).message, "Navnet kan ha 80 tegn.");
  assert.equal(chore({ title: "Lang", instructions: "a".repeat(2001) }).message, "Forklaringen kan ha 2000 tegn.");
  assert.equal(chore({ title: "Punkt", doneCriteria: ["a".repeat(121)] }).message, "Hvert punkt kan ha 120 tegn.");
  assert.equal(chore({ title: "Gruppe", choiceGroup: "a".repeat(41) }).message, "Valggruppen kan ha 40 tegn.");
  assert.equal(chore({ title: "a".repeat(80), instructions: "a".repeat(2000) }).ok, true);

  while (state.chores.length < LIMITS.chores) chore({ title: `Oppgave ${state.chores.length}` });
  assert.equal(chore({ title: "En til" }).message, "Familien kan ha høyst 200 oppgaver.");
  assert.equal(duplicateChore(state, state.chores[0].id).message, "Familien kan ha høyst 200 oppgaver.");
  const first = state.chores[0];
  assert.equal(chore({ ...first, title: "Ny tittel" }).ok, true, "En oppgave som finnes, kan lagres når grensen er nådd");

  while (state.duties.length < LIMITS.duties) upsertDuty(state, { title: `Plikt ${state.duties.length}` });
  assert.equal(upsertDuty(state, { title: "En til" }).message, "Familien kan ha høyst 50 hverdagsplikter.");
  assert.equal(upsertDuty(state, { ...state.duties[0], title: "Ny" }).ok, true);
  assert.equal(upsertDuty(state, { title: "a".repeat(81) }).message, "Navnet kan ha 80 tegn.");

  assert.equal(upsertChild(state, { name: "a".repeat(41) }).message, "Navnet kan ha 40 tegn.");
  while (state.children.length < LIMITS.children) upsertChild(state, { name: `Barn ${state.children.length}` });
  assert.equal(upsertChild(state, { name: "En til" }).message, "Familien kan ha høyst 12 barn.");
  assert.equal(upsertChild(state, { ...state.children[0], name: "Nytt navn" }).ok, true);

  // guard_family_size i schema.sql har de samme antallene.
  const schema = readFileSync(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  const most = (table) => Number(schema.match(new RegExp(`when '${table}' then most := (\\d+)`))?.[1]);
  assert.equal(most("children"), LIMITS.children);
  assert.equal(most("chores"), LIMITS.chores);
  assert.equal(most("duties"), LIMITS.duties);
  assert.equal(most("allowed_emails"), LIMITS.accounts);
  assert.equal(most("adults"), MAX_ADULTS);
});

test("et barn slettes med alt som er barnets, og en felles oppgave det hadde tatt, blir ledig", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  const own = upsertChore(state, { title: "Mat hunden", amountKr: 20, childId: "ola" }).chore;
  const duty = upsertDuty(state, { title: "Puss tennene", childId: "ola" }).duty;
  const sharedDuty = upsertDuty(state, { title: "Re sengen", childId: null }).duty;
  materialize(state, "2026-12-02");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  assert.equal(toggleInstance(state, ola.id, "2026-12-02").ok, true);
  assert.equal(fugl.status, "taken");
  toggleDuty(state, "ola", duty.id, "2026-12-02");
  assert.equal(proposeMission(state, "ola", { title: "Vask bilen", problem: "Skitten", solution: "Vaske", priceKr: 50 }).ok, true);
  assert.equal(setGoal(state, "ola", { title: "Ball", targetKr: 200 }, "2026-12-02T08:00:00Z").ok, true);
  state.allowedEmails.push({ email: "ola@example.com", role: "child", displayName: "Ola", childId: "ola" });
  state.allowedEmails.push({ email: "nils@example.com", role: "parent", displayName: "Nils", childId: null });
  state.payouts.push({ id: "p-ola", childId: "ola", periodId: "ola_2026-11-27", amountKr: 20, paid: false });
  state.reminderLog.push("ola|2026-12-01", "fugl|2026-12-01");

  const result = removeChild(state, "ola");
  assert.equal(result.ok, true);
  assert.deepEqual(childrenOf(state).map((child) => child.id), ["fugl"]);
  assert.equal(state.chores.some((chore) => chore.id === own.id), false);
  assert.equal(state.chores.some((chore) => chore.id === shared.id), true);
  assert.deepEqual(state.duties.map((item) => item.id), [sharedDuty.id]);
  assert.equal(Object.values(state.periods).some((period) => period.childId === "ola"), false);
  assert.equal(state.instances.some((item) => item.childId === "ola"), false);
  assert.equal(state.payouts.length, 0);
  assert.equal(state.dutyChecks.ola, undefined);
  assert.deepEqual(state.reminderLog, ["fugl|2026-12-01"]);
  assert.equal(state.missions.length, 0);
  assert.equal(state.goals.length, 0);
  assert.deepEqual(state.allowedEmails.map((item) => item.email), ["nils@example.com"]);
  // Søppelet Ola tok, er ledig for Fugl igjen.
  assert.equal(fugl.status, "open");
  assert.equal(fugl.takenBy, null);

  // Det siste barnet kan ikke slettes.
  assert.match(removeChild(state, "fugl").message, /minst ett barn/);
  assert.equal(childrenOf(state).length, 1);
  assert.match(removeChild(state, "finnes-ikke").message, /Fant ikke/);
});

test("en felles oppgave i en stengt uke beholder at den var tatt, men ikke av hvem", () => {
  const state = family();
  const shared = upsertChore(state, { title: "Tøm søppel", amountKr: 30, childId: null }).chore;
  materialize(state, "2026-12-02");
  const fugl = find(state, "fugl", shared.id, "2026-11-27");
  const ola = find(state, "ola", shared.id, "2026-11-27");
  toggleInstance(state, ola.id, "2026-12-02");
  state.periods["fugl_2026-11-27"].closed = true;
  removeChild(state, "ola");
  assert.equal(fugl.status, "taken");
  assert.equal(fugl.takenBy, null);
});

// PERF-07 (1.20.0): bildet kopieres ikke inn i uken, verken når uken lages eller når oppgaven endres.
test("bildet blir på oppgaven i katalogen og kopieres ikke inn i uken", () => {
  const PICTURE = "data:image/jpeg;base64,QUJD";
  const state = blankState();
  const chore = state.chores[0];
  const result = upsertChore(state, { ...chore, instructionImage: PICTURE });
  assert.equal(result.ok, true);
  materialize(state, TEST_PLAN.anchorDate);
  const copies = state.instances.filter((item) => item.choreId === chore.id);
  assert.ok(copies.length > 0, "uken har oppgaven");
  assert.ok(copies.every((item) => item.instructionImage === null), "ingen kopi når uken lages");
  assert.equal(upsertChore(state, { ...chore, title: "Nytt navn", instructionImage: PICTURE }).ok, true);
  assert.ok(state.instances.filter((item) => item.choreId === chore.id).every((item) => item.instructionImage === null),
    "ingen kopi når oppgaven endres");
  assert.equal(state.chores.find((item) => item.id === chore.id).instructionImage, PICTURE, "bildet står på oppgaven");
});

// PERF-10 (fra 1.20.0): materialize hopper over stengte uker, og reglene bruker et oppslag fra uke til oppgaver.
test("materialize lar en stengt uke med låste krav være, men stenger åpne oppgaver i den", () => {
  const state = materialize(blankState(), "2026-12-02");
  const first = Object.values(state.periods).sort((a, b) => a.start.localeCompare(b.start))[0];
  materialize(state, addDays(first.end, 1));
  assert.equal(first.closed, true);
  assert.equal(first.requirementsFrozen, true);
  const frozen = structuredClone(first.requirements);
  // Katalogen endres etter at uken er stengt. Kravene i den stengte uken skal ikke følge med.
  state.chores = state.chores.filter((chore) => !first.requirements.fixedIds.includes(chore.id) || chore.id !== first.requirements.fixedIds[0]);
  materialize(state, addDays(first.end, 8));
  assert.deepEqual(first.requirements, frozen);
  // En åpen oppgave i en stengt uke blir likevel «Ikke gjort», som før.
  const item = state.instances.find((entry) => entry.periodId === first.id);
  item.status = "open";
  materialize(state, addDays(first.end, 8));
  assert.equal(item.status, "missed");
});

test("periodQualifies, periodIsEmpty og periodSummaries gir det samme med og uten oppslag", () => {
  const state = materialize(blankState(), "2026-12-02");
  const child = childrenOf(state)[0];
  const period = Object.values(state.periods).find((entry) => entry.childId === child.id && entry.start <= "2026-12-02" && entry.end >= "2026-12-02");
  for (const item of state.instances.filter((entry) => entry.periodId === period.id && entry.status === "open")) {
    item.criteriaDone = [...item.doneCriteria];
    toggleInstance(state, item.id, "2026-12-02");
  }
  submitWeek(state, period.id, "2026-12-02");
  approvePending(state, period.id, "2026-12-02", "2026-12-02T18:00:00Z");
  const index = indexInstances(state);
  for (const entry of Object.values(state.periods)) {
    assert.equal(periodQualifies(state, entry, index), periodQualifies(state, entry), entry.id);
    assert.equal(periodIsEmpty(state, entry, index), periodIsEmpty(state, entry), entry.id);
  }
  assert.equal(periodQualifies(state, period, index), true);
  const summary = periodSummaries(state, "2026-12-02", child.id).find((row) => row.period.id === period.id);
  assert.equal(summary.status, "fullfort");
  assert.deepEqual(summary.instances.map((item) => item.id).sort(), state.instances.filter((item) => item.periodId === period.id).map((item) => item.id).sort());
});

test("formatKr og osloToday gir det samme når formatet brukes om igjen", () => {
  assert.equal(formatKr(1250), formatKr(1250));
  assert.match(formatKr(1250), /^1\s250 kr$/);
  assert.equal(osloToday(new Date("2026-12-07T23:30:00Z")), "2026-12-08");
  assert.equal(osloToday(new Date("2026-06-30T22:30:00Z")), "2026-07-01");
});

// Fra 1.24.0: like kopier er én rad i katalogen, med «Ganger per uke».
function catalogState() {
  const state = materialize(blankState(), "2026-12-15");
  const period = Object.values(state.periods).find((entry) => entry.start <= "2026-12-15" && entry.end >= "2026-12-15");
  const open = () => state.instances.filter((item) => item.periodId === period.id && item.status === "open");
  const order = () => state.chores.slice().sort((a, b) => a.position - b.position).map((chore) => chore.id);
  return { state, period, open, order };
}

function choreInput(state, id, change = {}) {
  const chore = state.chores.find((item) => item.id === id);
  return { ...chore, doneCriteria: [...chore.doneCriteria], times: choreCopies(state, id).length, ...change };
}

test("like kopier står på én rad i katalogen, og eget område og valggruppe står alene (1.24.0)", () => {
  const { state } = catalogState();
  const rows = catalogRows(state.chores.slice().sort((a, b) => a.position - b.position));
  assert.deepEqual(rows.map((row) => `${row[0].id} ×${row.length}`), ["bad ×1", "gang ×1", "oppvask-1 ×2", "klaer-1 ×2", "middag ×1"]);
  assert.deepEqual(choreCopies(state, "oppvask-2").map((chore) => chore.id), ["oppvask-1", "oppvask-2"]);
  assert.deepEqual(choreCopies(state, "finnes-ikke"), []);
  // En kopi med et annet beløp er en egen rad.
  state.chores.find((chore) => chore.id === "klaer-2").amountKr = 45;
  assert.equal(choreCopies(state, "klaer-1").length, 1);
  // Eget område og valggruppe står alltid alene, selv med samme navn.
  const area = upsertChore(state, { title: "Rydd rommet", amountKr: 30, childId: "fugl", egetOmrade: true }).chore;
  const twin = duplicateChore(state, area.id).chore;
  assert.deepEqual(choreCopies(state, area.id).map((chore) => chore.id), [area.id]);
  assert.equal(catalogRows([area, twin]).length, 2);
});

test("«Ganger per uke» godtar et helt tall fra 1 til 7", () => {
  assert.equal(MAX_TIMES, 7);
  assert.equal(parseTimes("2"), 2);
  assert.equal(parseTimes(" 7 "), 7);
  for (const bad of ["0", "8", "1.5", "-1", "to", ""]) assert.equal(parseTimes(bad), null, bad);
});

test("lagring av en rad endrer alle kopiene og de åpne ukene deres", () => {
  const { state, open } = catalogState();
  const result = saveChoreRow(state, choreInput(state, "oppvask-1", { title: "Tøm oppvaskmaskinen", amountKr: "60" }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.chores.map((chore) => chore.id), ["oppvask-1", "oppvask-2"]);
  assert.deepEqual(result.removed, []);
  for (const id of ["oppvask-1", "oppvask-2"]) {
    const chore = state.chores.find((item) => item.id === id);
    assert.equal(chore.title, "Tøm oppvaskmaskinen");
    assert.equal(chore.amountKr, 60);
  }
  const week = open().filter((item) => item.choreId.startsWith("oppvask"));
  assert.equal(week.length, 2);
  assert.ok(week.every((item) => item.title === "Tøm oppvaskmaskinen" && item.amountKr === 60));
  assert.equal(choreCopies(state, "oppvask-1").length, 2);
});

test("flere ganger lager kopier rett etter den siste, og de kommer med i den åpne uken", () => {
  const { state, open, order } = catalogState();
  const result = saveChoreRow(state, choreInput(state, "klaer-1", { times: "3" }));
  assert.equal(result.ok, true);
  assert.equal(result.chores.length, 3);
  const added = result.chores[2].id;
  assert.deepEqual(order(), ["bad", "gang", "oppvask-1", "oppvask-2", "klaer-1", "klaer-2", added, "middag"]);
  assert.equal(state.chores.find((chore) => chore.id === added).title, "Brett klær");
  materialize(state, "2026-12-15");
  assert.equal(open().filter((item) => item.title === "Brett klær").length, 3);
  // En helt ny oppgave kan også stå flere ganger med en gang.
  const fresh = saveChoreRow(state, { title: "Vann blomstene", amountKr: "15", childId: "fugl", times: "2" });
  assert.equal(fresh.ok, true);
  assert.equal(choreCopies(state, fresh.chore.id).length, 2);
});

test("færre ganger tar bort den siste kopien som ikke er påbegynt, og det som er huket av, blir stående", () => {
  const { state, open } = catalogState();
  const first = open().find((item) => item.choreId === "oppvask-1");
  first.criteriaDone = [...first.doneCriteria];
  first.checked = true;
  // oppvask-2 er ikke påbegynt, så den går selv om den står sist.
  let result = saveChoreRow(state, choreInput(state, "oppvask-1", { times: "1" }));
  assert.equal(result.ok, true);
  assert.deepEqual(result.removed, ["oppvask-2"]);
  assert.ok(state.chores.some((chore) => chore.id === "oppvask-1"));
  assert.ok(open().find((item) => item.choreId === "oppvask-1").checked);
  assert.equal(open().filter((item) => item.choreId === "oppvask-2").length, 0);
  // Er den siste påbegynt, går den første.
  const second = open().find((item) => item.choreId === "klaer-2");
  second.criteriaDone = [second.doneCriteria[0]];
  result = saveChoreRow(state, choreInput(state, "klaer-1", { times: "1" }));
  assert.deepEqual(result.removed, ["klaer-1"]);
  assert.equal(result.chore.id, "klaer-2");
  // Er ingen påbegynt, går den siste.
  saveChoreRow(state, choreInput(state, "middag", { times: "3" }));
  const copies = choreCopies(state, "middag").map((chore) => chore.id);
  result = saveChoreRow(state, choreInput(state, "middag", { times: "2" }));
  assert.deepEqual(result.removed, [copies[2]]);
});

test("en ugyldig rad endrer ingenting", () => {
  const { state } = catalogState();
  const before = structuredClone(state);
  for (const change of [{ times: "0" }, { times: "8" }, { times: "to" }, { times: "2", egetOmrade: true }, { times: "2", choiceGroup: "Kjøkken" }, { title: "", times: "1" }]) {
    const result = saveChoreRow(state, choreInput(state, "oppvask-1", change));
    assert.equal(result.ok, false, JSON.stringify(change));
    assert.deepEqual(state, before, JSON.stringify(change));
  }
  assert.match(saveChoreRow(state, choreInput(state, "bad", { times: "2", egetOmrade: true })).message, /én gang i uken/);
  while (state.chores.length < LIMITS.chores - 1) state.chores.push({ ...state.chores[0], id: `fyll-${state.chores.length}`, title: `Fyll ${state.chores.length}`, position: state.chores.length });
  const full = saveChoreRow(state, choreInput(state, "bad", { times: "3" }));
  assert.equal(full.ok, false);
  assert.match(full.message, /høyst 200 oppgaver/);
  assert.equal(state.chores.length, LIMITS.chores - 1);
});

test("«Slett oppgaven» sletter alle kopiene på raden", () => {
  const { state, open } = catalogState();
  assert.equal(deleteChoreRow(state, "oppvask-2"), 2);
  assert.ok(!state.chores.some((chore) => chore.id.startsWith("oppvask")));
  assert.equal(open().filter((item) => item.choreId.startsWith("oppvask")).length, 0);
  assert.equal(deleteChoreRow(state, "finnes-ikke"), 0);
});

test("en rad flyttes med alle kopiene, og barnets åpne uke følger etter", () => {
  const { state, open, order } = catalogState();
  reorderChore(state, "klaer-2", -1, "fugl");
  assert.deepEqual(order(), ["bad", "gang", "klaer-1", "klaer-2", "oppvask-1", "oppvask-2", "middag"]);
  reorderChore(state, "middag", -1, "fugl");
  assert.deepEqual(order(), ["bad", "gang", "klaer-1", "klaer-2", "middag", "oppvask-1", "oppvask-2"]);
  reorderChore(state, "bad", -1, "fugl");
  assert.deepEqual(order().slice(0, 2), ["bad", "gang"]);
  const sort = Object.fromEntries(open().map((item) => [item.choreId, item.sortOrder]));
  assert.ok(sort["klaer-2"] < sort.middag && sort.middag < sort["oppvask-1"]);
});

test("summen under Oppgaver: det barnet får når alt er gjort, med bonus (1.25.0)", () => {
  const state = materialize(blankState(), "2026-12-15");
  // Sju oppgaver: 80 + 70 + 2 × 50 + 2 × 40 + 40 = 370 kr. Bonusen krever 3, og gir 50 kr.
  assert.deepEqual(weekPotential(state, "fugl"), {
    count: 7, choreMinKr: 370, choreMaxKr: 370, bonusKr: 50, bonusNeed: 3, minKr: 420, maxKr: 420, shared: false,
  });

  // En valggruppe der barnet velger én av to: summen er et spenn.
  const byId = (id) => state.chores.find((chore) => chore.id === id);
  Object.assign(byId("bad"), { choiceGroup: "Bad eller gang", choicePick: 1 });
  Object.assign(byId("gang"), { choiceGroup: "Bad eller gang", choicePick: 1 });
  let total = weekPotential(state, "fugl");
  assert.equal(total.count, 6);
  assert.deepEqual([total.choreMinKr, total.choreMaxKr, total.minKr, total.maxKr], [290, 300, 340, 350]);

  // En oppgave som er av, er ikke med. En felles oppgave er med.
  byId("middag").active = false;
  state.chores.push({ ...byId("klaer-1"), id: "felles-hund", title: "Lufte hunden", amountKr: 30, childId: null, position: 9 });
  total = weekPotential(state, "fugl");
  assert.deepEqual([total.count, total.choreMinKr, total.choreMaxKr, total.shared], [6, 280, 290, true]);

  // For få oppgaver til bonusen: ingen bonus, men kravet står der.
  state.children[0].bonusChores = 10;
  total = weekPotential(state, "fugl");
  assert.deepEqual([total.bonusKr, total.bonusNeed, total.minKr], [0, 10, 280]);
  // Uten bonus i det hele tatt: ingen krav å vise.
  state.children[0].bonusAmount = 0;
  assert.equal(weekPotential(state, "fugl").bonusNeed, 0);
});

test("pushOffer: hva Varsler-siden viser på denne telefonen (1.30.0)", () => {
  const ready = { cloud: true, configured: true, supported: true };
  assert.equal(pushOffer(), "local");
  assert.equal(pushOffer({ ...ready, cloud: false }), "local");
  assert.equal(pushOffer({ ...ready, configured: false }), "setup");
  assert.equal(pushOffer({ ...ready, supported: false, apple: true }), "install", "iPhone i Safari");
  assert.equal(pushOffer({ ...ready, supported: false, apple: true, standalone: true }), "unsupported", "iPhone med for gammel iOS");
  assert.equal(pushOffer({ ...ready, supported: false }), "unsupported");
  assert.equal(pushOffer({ ...ready, permission: "denied", subscribed: true }), "denied");
  assert.equal(pushOffer({ ...ready, permission: "granted" }), "off");
  assert.equal(pushOffer({ ...ready, permission: "granted", subscribed: true }), "on");
  assert.equal(pushOffer({ ...ready, apple: true, standalone: true, subscribed: true }), "on");
});

test("vapidKeyBytes godtar bare en offentlig P-256-nøkkel i base64url", () => {
  const point = new Uint8Array(65).fill(7);
  point[0] = 4;
  const key = Buffer.from(point).toString("base64url");
  assert.deepEqual([...vapidKeyBytes(key)], [...point]);
  assert.deepEqual([...vapidKeyBytes(` ${key} `)], [...point]);
  const wrongStart = Buffer.from(new Uint8Array(65).fill(4).map((value, index) => (index ? value : 3))).toString("base64url");
  assert.equal(vapidKeyBytes(wrongStart), null);
  assert.equal(vapidKeyBytes(""), null);
  assert.equal(vapidKeyBytes(undefined), null);
  assert.equal(vapidKeyBytes(key.slice(1)), null);
  assert.equal(vapidKeyBytes(key.replace(/.$/, "+")), null);
});

// F-01: pause eller ferieuke for et barn. Ukene i testplanen: 11.–18. desember, 25. desember – 1. januar,
// 8.–15. januar og 22.–29. januar.
test("F-01: pausen på barnet er begge datoene eller ingen, og høyst et år", () => {
  assert.equal(isIsoDate("2026-12-25"), true);
  assert.equal(isIsoDate("2026-02-30"), false);
  assert.equal(isIsoDate("25.12.2026"), false);
  const ok = normalizeChild({ ...anchor, pauseFrom: "2026-12-25", pauseUntil: "2027-01-01" });
  assert.deepEqual([ok.pauseFrom, ok.pauseUntil], ["2026-12-25", "2027-01-01"]);
  for (const [from, until] of [["2026-12-25", null], [null, "2027-01-01"], ["2027-01-01", "2026-12-25"], ["2026-12-25", "2026-02-30"],
    ["2026-12-25", addDays("2026-12-25", MAX_PAUSE_DAYS + 1)]]) {
    const child = normalizeChild({ ...anchor, pauseFrom: from, pauseUntil: until });
    assert.deepEqual([child.pauseFrom, child.pauseUntil], [null, null], `${from} til ${until}`);
  }
  assert.equal(normalizeChild({ ...anchor, pauseFrom: "2026-12-25", pauseUntil: addDays("2026-12-25", MAX_PAUSE_DAYS) }).pauseFrom, "2026-12-25");
  assert.equal(normalizeChild({}).pauseFrom, null);

  // En uke er på pause når den begynner innenfor pausen.
  assert.equal(pausedOn(ok, "2026-12-25"), true);
  assert.equal(pausedOn(ok, "2026-12-11"), false);
  assert.equal(pausedOn(ok, "2027-01-08"), false);
  assert.equal(pausedOn(normalizeChild(anchor), "2026-12-25"), false);

  assert.deepEqual(pauseOf(ok, "2026-12-15"), { from: "2026-12-25", until: "2027-01-01", now: false });
  assert.deepEqual(pauseOf(ok, "2026-12-27"), { from: "2026-12-25", until: "2027-01-01", now: true });
  assert.equal(pauseOf(ok, "2027-01-02"), null);
});

test("F-01: forelderen velger blant ukene barnet er hos dere, fra uken som pågår", () => {
  assert.deepEqual(pauseWeeks(anchor, "2026-12-15", 3).map((week) => [week.start, week.end]),
    [["2026-12-11", "2026-12-18"], ["2026-12-25", "2027-01-01"], ["2027-01-08", "2027-01-15"]]);
  // Mellom to uker er den neste først.
  assert.equal(pauseWeeks(anchor, "2026-12-20", 1)[0].start, "2026-12-25");
  // Før første uke starter listen med den.
  assert.equal(pauseWeeks(anchor, "2026-11-01", 1)[0].start, "2026-11-27");
  assert.deepEqual(pauseWeeks(null, "2026-12-15"), []);
  assert.equal(pauseWeeks(anchor, "2026-12-15").length, 12);
});

test("F-01: setPause sjekker datoene, og uten første dag tas pausen bort", () => {
  const state = blankState();
  assert.equal(setPause(state, "ukjent", "2026-12-25", "2027-01-01").ok, false);
  assert.match(setPause(state, "fugl", "2026-12-25", "").message, /starter og slutter/);
  assert.match(setPause(state, "fugl", "2027-01-08", "2027-01-01").message, /slutte før/);
  assert.match(setPause(state, "fugl", "2026-12-25", "2028-01-01").message, /et år/);
  assert.match(setPause(state, "fugl", "2026-12-11", "2026-12-18", "2026-12-20").message, /over/);
  const result = setPause(state, "fugl", "2026-12-25", "2027-01-01", "2026-12-15");
  assert.equal(result.ok, true);
  assert.equal(state.children[0].pauseFrom, "2026-12-25");
  assert.equal(state.children[0].pauseUntil, "2027-01-01");
  assert.equal(state.children[0].anchorDate, anchor.anchorDate);
  assert.equal(setPause(state, "fugl", null, null).ok, true);
  assert.equal(state.children[0].pauseFrom, null);
  assert.equal(state.children[0].pauseUntil, null);
});

test("F-01: en uke på pause har ingen oppgaver og ingen påminnelse, og verken teller eller bryter rekken", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const instance of [...state.instances]) toggleInstance(state, instance.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-18");
  approvePending(state, "fugl_2026-12-11", "2026-12-18", "2026-12-18T20:00:00Z");
  assert.equal(streakInfo(state, "2026-12-18").streak, 1);

  assert.equal(setPause(state, "fugl", "2026-12-25", "2027-01-01", "2026-12-18").ok, true);
  materialize(state, "2026-12-26");
  const holiday = state.periods["fugl_2026-12-25"];
  assert.equal(holiday.paused, true);
  assert.deepEqual(holiday.requirements, { fixedIds: [], groups: [] });
  assert.equal(state.instances.filter((item) => item.periodId === holiday.id).length, 0);
  assert.equal(reminderPlan(state, "fugl", "2026-12-26", 18, weekdayOf("2026-12-26"), true).reason, "pause");
  assert.equal(periodSummaries(state, "2026-12-26").find((row) => row.period.id === holiday.id).status, "pause");
  assert.equal(pickChore(state, holiday.id, state.chores.find((chore) => chore.choiceGroup)?.id || "x").ok, false);

  materialize(state, "2027-01-02");
  assert.equal(holiday.closed, true);
  assert.equal(streakInfo(state, "2027-01-02").streak, 1);
  assert.equal(streakInfo(state, "2027-01-02").completedWeeks, 1);

  // Uken etter pausen er en vanlig uke, og en hel uke gir to på rad.
  materialize(state, "2027-01-08");
  const after = state.periods["fugl_2027-01-08"];
  assert.equal(after.paused, false);
  assert.ok(state.instances.some((item) => item.periodId === after.id));
  for (const item of state.instances.filter((row) => row.periodId === after.id)) toggleInstance(state, item.id);
  assert.equal(submitWeek(state, after.id, "2027-01-08").ok, true);
  approvePending(state, after.id, "2027-01-08", "2027-01-08T20:00:00Z");
  assert.equal(streakInfo(state, "2027-01-08").streak, 2);

  // En uke som er over, står fast om pausen tas bort senere.
  setPause(state, "fugl", null, null);
  materialize(state, "2027-01-09");
  assert.equal(holiday.paused, true);
  assert.equal(streakInfo(state, "2027-01-09").streak, 2);
});

test("F-01: pause midt i uken fjerner det som ikke er huket av, og uten pause kommer oppgavene tilbake", () => {
  const state = materialize(blankState(), "2026-12-15");
  const week = "fugl_2026-12-11";
  const own = state.instances.filter((item) => item.periodId === week);
  assert.ok(own.length >= 2);
  toggleInstance(state, own[0].id, "2026-12-15");
  assert.equal(proposeMission(state, "fugl", { title: "Rydde boden", problem: "Rotete", solution: "Sortere", priceKr: 40 }).ok, true);
  const mission = state.missions[0];
  assert.equal(approveMission(state, mission.id, "2026-12-15").ok, true);
  assert.ok(state.instances.some((item) => item.periodId === week && item.missionId === mission.id));

  setPause(state, "fugl", "2026-12-11", "2026-12-18", "2026-12-15");
  materialize(state, "2026-12-15");
  const left = state.instances.filter((item) => item.periodId === week);
  assert.equal(state.periods[week].paused, true);
  assert.deepEqual(left.filter((item) => !item.missionId).map((item) => item.id), [own[0].id]);
  assert.ok(left.some((item) => item.missionId === mission.id));
  assert.equal(reminderPlan(state, "fugl", "2026-12-15", 18, weekdayOf("2026-12-15"), true).send, false);

  // Pausen tas bort mens uken pågår: oppgavene kommer tilbake.
  setPause(state, "fugl", null, null);
  materialize(state, "2026-12-16");
  assert.equal(state.periods[week].paused, false);
  assert.equal(state.instances.filter((item) => item.periodId === week && !item.missionId).length, own.length);

  // På pause igjen: det som er huket av, kan sendes inn, og pausen står fast når uken stenges ved ukeslutt.
  setPause(state, "fugl", "2026-12-11", "2026-12-18", "2026-12-16");
  materialize(state, "2026-12-16");
  assert.equal(submitWeek(state, week, "2026-12-16").ok, true);
  assert.equal(state.instances.find((item) => item.id === own[0].id).status, "pending");
  materialize(state, "2026-12-19");
  setPause(state, "fugl", null, null);
  materialize(state, "2026-12-20");
  assert.equal(state.periods[week].paused, true);
});

test("F-01: en ekstra oppgave som blir godkjent under pausen, venter til neste uke uten pause", () => {
  const state = blankState();
  setPause(state, "fugl", "2026-12-11", "2026-12-18");
  materialize(state, "2026-12-15");
  assert.equal(proposeMission(state, "fugl", { title: "Vaske bilen", problem: "Skitten", solution: "Vaske", priceKr: 50 }).ok, true);
  const mission = state.missions[0];
  assert.equal(approveMission(state, mission.id, "2026-12-15").ok, true);
  materialize(state, "2026-12-16");
  assert.equal(mission.instanceId, null);
  assert.equal(state.instances.some((item) => item.missionId === mission.id), false);
  materialize(state, "2026-12-26");
  assert.equal(mission.instanceId, "i-fugl_2026-12-25-" + mission.id);
  assert.ok(state.instances.some((item) => item.periodId === "fugl_2026-12-25" && item.missionId === mission.id));
});

test("valgte betalere er uavhengige av nye foreldre, andre barn og tidligere utbetalinger", () => {
  const state = materialize(blankState(), "2026-12-02");
  const child = state.children[0];
  const save = (payerSelection, firstPayer) => upsertChild(state, { name: child.name, id: child.id, payerSelection, firstPayer });
  const weeks = [0, 1, 2, 3].map(index => ({ index }));
  const rotation = () => weeks.map(p => payerFor(p, state.children[0], state.adults));
  assert.equal(save(["nils", "mor"], "mor").ok, true);
  const history = [{ id: "old", payer: "mor", paid: true, amountKr: 100 }];
  state.payouts = structuredClone(history);
  state.adults.push({ id: "kim", name: "Kim", position: 2 });
  assert.deepEqual(rotation(), ["mor", "nils", "mor", "nils"]);
  assert.equal(save([], "").ok, false);
  assert.equal(save(["ukjent"], "").ok, false);
  assert.equal(save(["mor", "mor"], "mor").ok, false);
  assert.equal(save(["mor", "kim"], "nils").ok, false);
  assert.equal(save(["nils", "kim"], "kim").ok, true);
  assert.deepEqual(rotation(), ["kim", "nils", "kim", "nils"]);
  assert.equal(removeAdult(state, "nils").ok, false);
  assert.equal(payerFor({ index: 1, payerOverride: "mor" }, state.children[0], state.adults), "mor");
  assert.equal(upsertChild(state, { name: "Lin", payerSelection: ["mor"] }).ok, true);
  assert.equal(state.children[1].payerMode, "mor");
  assert.equal(save(["kim"]).ok, true);
  assert.deepEqual(rotation(), ["kim", "kim", "kim", "kim"]);
  assert.equal(state.children[0].payerIds, undefined);
  assert.deepEqual(state.payouts, history);
});

test("barnet får velge i åpen uke, og faste oppgaver kommer tilbake", () => {
  const { state, period, open } = catalogState();
  const ids = ["bad", "gang"];
  assert.ok(saveChoices(state, "fugl", "", ids, 1).ok);
  materialize(state, "2026-12-15");
  assert.equal(open().filter(i => ids.includes(i.choreId)).length, 0);
  const name = period.requirements.groups[0].name;
  assert.ok(pickChore(state, period.id, "gang").ok);
  assert.equal(pickChore(state, period.id, "bad").ok, false);
  assert.ok(saveChoices(state, "fugl", name, [], 1).ok);
  materialize(state, "2026-12-15");
  assert.equal(open().filter(i => ids.includes(i.choreId) && !i.choiceGroup).length, 2);
});

test("påbegynt arbeid beholdes, og ugyldige valg endrer ingenting", () => {
  const { state, period, open } = catalogState();
  const bad = open().find(i => i.choreId === "bad");
  bad.criteriaDone.push("Speil klart");
  const before = structuredClone(state);
  for (const ids of [["bad"], ["bad","oppvask-1"], ["bad","ukjent"]])
    assert.equal(saveChoices(state, "fugl", "", ids, 1).ok, false);
  assert.deepEqual(state, before);
  assert.ok(saveChoices(state, "fugl", "", ["bad","gang"], 1).ok);
  assert.deepEqual(period.picks[bad.choiceGroup], ["bad"]);
  assert.deepEqual(bad.criteriaDone, ["Speil klart"]);
});

test("valg endrer ikke lukkede uker eller andre barns oppgaver", () => {
  const { state, period, open } = catalogState();
  for (const item of open()) {
    item.checked = true;
    item.criteriaDone = [...item.doneCriteria];
  }
  assert.ok(submitWeek(state, period.id, "2026-12-15").ok);
  const submitted = structuredClone({ period, items: state.instances });
  assert.equal(saveChoices(state, "annet", "", ["bad", "gang"], 1).ok, false);
  assert.ok(saveChoices(state, "fugl", "", ["bad", "gang"], 1).ok);
  materialize(state, "2026-12-15");
  assert.deepEqual({ period, items: state.instances }, submitted);
});

test("to påbegynte oppgaver kan ikke presses inn i ett valg", () => {
  const { state, open } = catalogState();
  for (const i of open().filter(i => ["bad","gang"].includes(i.choreId))) i.checked = true;
  const before = structuredClone(state);
  assert.equal(saveChoices(state, "fugl", "", ["bad", "gang"], 1).ok, false);
  assert.deepEqual(state, before);
});

test("Fuglen gir én reaksjon ved hver milepæl, også på korte lister", () => {
  const reaction = (done, total = 7) => birdReaction({ done, total });
  assert.equal(reaction(0), "");
  assert.match(reaction(1), /Første/);
  assert.equal(reaction(3), "");
  assert.match(reaction(4), /halvveis/);
  assert.match(reaction(6), /én igjen/);
  assert.match(reaction(7), /sende inn/);
  assert.match(reaction(1, 1), /sende inn/);
  assert.match(reaction(1, 2), /én igjen/);
  const progress = taskProgress([{ status: "open", checked: true }], { requirements: { groups: [{ name: "Velg", pick: 1 }] } });
  assert.equal(progress.total, 2);
  assert.match(birdReaction(progress), /én igjen/);
});

test("Rekord og antrekk følger godkjente hele uker, også etter brudd", () => {
  const state = materialize(blankState(), "2026-12-15");
  for (const i of state.instances) toggleInstance(state, i.id);
  submitWeek(state, "fugl_2026-12-11", "2026-12-18");
  assert.equal(streakInfo(state, "2026-12-20", "fugl").best, 0);
  approvePending(state, "fugl_2026-12-11", "2026-12-20");
  materialize(state, "2026-12-26");
  materialize(state, "2027-01-02");
  const info = streakInfo(state, "2027-01-02", "fugl");
  assert.equal(info.streak, 0);
  assert.equal(info.best, 1);
  const awards = birdAwards(state, "2027-01-02", "fugl", state.payouts);
  assert.equal(awards.record, 1);
  assert.deepEqual(awards.outfits.map(o => o.id), ["bow"]);
  assert.deepEqual(birdAwards(state, "2027-01-02", "fugl", []), { record: 0, outfits: [] });
  assert.equal(wornOutfit({ birdOutfit: "stars" }, birdProgress(1)).id, "bow");
  assert.equal(wornOutfit({ birdOutfit: "base" }, birdProgress(15)).id, "base");
  assert.equal(wornOutfit({ birdOutfit: "auto" }, birdProgress(15)).id, "stars");
});

test("Garderoben bevarer det nøyaktige utseendet til alle tidligere antrekk", () => {
  for (const { id, at } of BIRD_UNLOCKS) {
    const legacy = birdClothes({ birdOutfit: id }, birdProgress(15));
    assert.equal(birdMarkup(legacy), birdMarkup(id), id);
    assert.equal(birdMarkup(birdClothes({ birdOutfit: "auto" }, birdProgress(at))), birdMarkup(id));
    assert.ok(validWardrobe(legacy, birdProgress(at)));
    if (at) assert.equal(validWardrobe(legacy, birdProgress(at - 1)), false);
  }
});

test("Valgte plagg påvirkes ikke av ny opplåsing, og feil plagg avvises", () => {
  const wardrobe = { head: "cap", neck: "bandana", tail: "", effect: "" };
  assert.ok(validWardrobe(wardrobe, birdProgress(0)));
  assert.deepEqual(birdClothes({ wardrobe }, birdProgress(15)), wardrobe);
  assert.equal(validWardrobe({ ...wardrobe, head: "scarf" }), false);
  assert.equal(validWardrobe({ ...wardrobe, extra: "cap" }), false);
  assert.equal(validWardrobe({ ...wardrobe, effect: "stars" }, birdProgress(14)), false);
  assert.equal(validWardrobe(null), false);
  const draft = birdClothes({ wardrobe }, birdProgress(3));
  draft.head = "beanie";
  assert.equal(wardrobe.head, "cap");
  assert.equal(draft.neck, "bandana");
});

test("Bare barnets godkjente forekomster teller i garderoben", () => {
  const state = { instances: [
    { childId: "søster", status: "approved", missionId: "annen" },
    { childId: "fugl", status: "submitted", missionId: "venter" },
  ], payouts: [{ childId: "fugl" }, { childId: "fugl" }] };
  const clothes = { head: "", neck: "", tail: "", effect: "" };
  for (let n = 0; n <= 100; n++) {
    const progress = wardrobeProgress(state, "fugl", 0);
    assert.equal(progress.tasks, n);
    assert.equal(validWardrobe({ ...clothes, effect: "shades" }, progress), n >= 25);
    assert.equal(validWardrobe({ ...clothes, head: "phones" }, progress), n >= 50);
    assert.equal(validWardrobe({ ...clothes, neck: "cape" }, progress), n >= 100);
    assert.equal(validWardrobe({ ...clothes, head: "detective" }, progress), n >= 1);
    state.instances.push({ id: String(n), childId: "fugl", status: "approved", amountKr: 0, missionId: n ? null : "egen" });
  }
});

test("Tidligere plagg åpnes stille og nye plagg feires samlet én gang per barn", () => {
  const seen = new Set();
  const first = { tasks: 25, missions: 0 };
  const next = { tasks: 50, missions: 1 };
  assert.deepEqual(newGarments(first, seen, "a"), []);
  assert.deepEqual(newGarments(next, seen, "b"), []);
  assert.deepEqual(newGarments(next, seen, "a").map(g => g.id), ["phones", "detective"]);
  assert.deepEqual(newGarments(next, seen, "a"), []);
});

test("Juleantrekket er gratis, beholder halepynt og følger vanlige låsekrav", () => {
  const clothes = { ...birdClothes(null, birdProgress(1)), ...CHRISTMAS };
  assert.equal(clothes.tail, "bow");
  assert.ok(validWardrobe(clothes, birdProgress(1)));
  assert.ok(!validWardrobe(clothes, birdProgress(0)));
  assert.ok(validWardrobe({ ...clothes, tail: "" }, birdProgress(0)));
  for (const slot of Object.keys(CHRISTMAS)) {
    assert.notEqual(birdMarkup(clothes), birdMarkup({ ...clothes, [slot]: "" }));
  }
});

test("Hvert plagg har et triks og kombinasjoner gir én tur per kategori", () => {
  const empty = { head: "", neck: "", tail: "", effect: "" };
  assert.deepEqual(birdTricks(empty), []);
  for (const { id, slot } of GARMENTS) {
    const clothes = { ...empty, [slot]: id };
    const tricks = birdTricks(clothes);
    assert.equal(tricks.length, 1, id);
    assert.ok(tricks[0].message.length);
    assert.equal(tricks[0].id, id === "royal" ? "crown" : id);
  }
  const full = birdClothes(null, birdProgress(15));
  assert.deepEqual(birdTricks(full).map(t => t.id), ["crown", "scarf", "bow", "stars"]);
  assert.deepEqual(birdTricks({ head: "toString", effect: "unknown" }), []);
});

test("Bare interaktive fugler får rekvisitter som passer til antrekket", () => {
  const dressed = { head: "detective", effect: "snow" };
  assert.doesNotMatch(birdMarkup(dressed), /trick-|piece-/);
  const bird = birdMarkup(dressed, "calm", true, true);
  assert.match(bird, /trick-lens/);
  assert.match(bird, /trick-flake/);
  assert.doesNotMatch(bird, /trick-notes/);
});

test("Eget plaggmål overstyrer automatisk fremgang, innsending gir ingen plagg", () => {
  const state = { instances: Array.from({ length: 24 }, () => ({ childId: "a", status: "approved" })) };
  const goal = (id, weeks = 0, pending = 0) => birdGoal(wardrobeProgress(state, "a", weeks, pending), id);
  assert.equal(goal().garment.id, "shades");
  assert.equal(goal("phones").remaining, 26);
  state.instances.push({ childId: "b", status: "pending" }, { childId: "a", status: "open" });
  assert.equal(goal().waiting, false);
  assert.equal(goal(null, 0, 1).garment.id, "bow");
  assert.equal(goal("crown", 8, 2).waiting, true);
  state.instances.push({ childId: "a", status: "pending", missionId: "egen" });
  assert.equal(goal().waiting, true);
  assert.equal(goal("detective").waiting, true);
  assert.equal(goal("shades").remaining, 1);
  assert.equal(goal("phones").waiting, false);
  state.instances.at(-1).status = "approved";
  assert.equal(goal("shades").remaining, 0);
  assert.equal(goal("detective").waiting, false);
  assert.equal(goal("ukjent").garment.id, "phones");
  for (let i = 0; i < 75; i++) state.instances.push({ childId: "a", status: "approved" });
  assert.equal(goal(null, 15), undefined);
});

test("Personligheter varierer mellom uker og holder seg til de samme milepælene", () => {
  for (const style of Object.keys(BIRD_PERSONALITIES)) {
    const line = (done, week) => birdReaction({ done, total: 7 }, style, week);
    for (const done of [1, 4, 6, 7]) {
      assert.ok(line(done, 0));
      assert.notEqual(line(done, 0), line(done, 1));
      assert.equal(line(done, 0), line(done, 2));
    }
    for (const done of [0, 2, 3, 5]) assert.equal(line(done, 0), "");
    for (const week of [0, 1]) assert.match(birdReaction({ done: 1, total: 1 }, style, week), /sende inn/);
  }
  for (const id of [null, undefined, "constructor", "ukjent"]) assert.equal(personalityId(id), "calm");
});

test("historikken begrenser detaljer etter sortering og samler utbetalingene først", () => {
  const state = blankState();
  for (let n = 1; n <= 10; n++) {
    const id = "uke" + n;
    state.periods[id] = { start: addDays("2025-01-01", n * 7), id };
    state.payouts.push({ childId: "fugl", periodId: id, amountKr: n, paid: true });
  }
  state.payouts.push({ childId: "fugl", periodId: "uke10", amountKr: 2, paid: false, thanks: "Flott!" });
  state.payouts.push({ childId: "annen", periodId: "uke10", amountKr: 200 });
  const all = weeksAchieved(state, "fugl");
  Object.defineProperty(state.payouts[0], "amountKr", { get() { throw Error("Leste skjult beløp"); } });
  const { weeks, total } = achievementHistory(state, "fugl");
  assert.equal(total, 10);
  assert.deepEqual(weeks, all.slice(0, 8));
  assert.equal(weeks[0].periodId, "uke10");
  assert.equal(weeks[0].paidKr, 10);
  assert.equal(weeks[0].amountKr, 12);
  assert.deepEqual(weeks[0].thanks, ["Flott!"]);
  assert.equal(weeks.at(-1).periodId, "uke3");
});

test("safeImage godtar bare lokale rasterbilder som data-URL, ikke eksterne lenker eller SVG", () => {
  assert.equal(safeImage("data:image/jpeg;base64,/9j/4AAQ"), "data:image/jpeg;base64,/9j/4AAQ");
  assert.equal(safeImage("data:image/png;base64,iVBORw0KGgo="), "data:image/png;base64,iVBORw0KGgo=");
  assert.equal(safeImage("data:image/webp;base64,UklGRg=="), "data:image/webp;base64,UklGRg==");
  assert.equal(safeImage("https://eksempel.no/sporing.png"), null);
  assert.equal(safeImage("http://eksempel.no/sporing.png"), null);
  assert.equal(safeImage("data:image/svg+xml;base64,PHN2Zz4="), null);
  assert.equal(safeImage("javascript:alert(1)"), null);
  assert.equal(safeImage(""), null);
});

test("periodSummaries gir samme resultat med ferdigbygd indeks fra indexInstances", () => {
  const state = materialize(blankState(), "2026-12-02");
  const childId = state.children[0].id;
  const fresh = periodSummaries(state, "2026-12-02", childId);
  const indexed = periodSummaries(state, "2026-12-02", childId, indexInstances(state));
  assert.deepEqual(indexed, fresh);
});

test("løpende godkjenning slår sammen ubetalte utbetalinger, gir bonus én gang og lar betalte stå (1.69.0)", () => {
  const state = materialize(blankState(), "2026-12-12");
  const periodId = "fugl_2026-12-11";
  const open = () => state.instances.filter((item) => item.periodId === periodId && item.status === "open");

  // Mandag: 1 oppgave sendes inn og godkjennes. Resten forblir åpen.
  toggleInstance(state, open()[0].id, "2026-12-12");
  const firstSubmit = submitWeek(state, periodId, "2026-12-12");
  assert.equal(firstSubmit.ok, true);
  assert.equal(firstSubmit.remainingOpen, 6);
  assert.equal(state.periods[periodId].closed, false);

  const firstApproval = approvePending(state, periodId, "2026-12-12", "2026-12-12T18:00:00Z", "Bra start!");
  assert.equal(firstApproval.ok, true);
  assert.equal(firstApproval.merged, false);
  assert.equal(firstApproval.payout.amountKr, 80);
  assert.equal(firstApproval.payout.bonusKr, 0);
  assert.equal(state.payouts.length, 1);

  // Onsdag: 2 oppgaver til sendes inn og godkjennes -> bonus (+50) utløses og slås sammen i samme ubetalte utbetaling.
  const mid = open().slice(0, 2);
  for (const item of mid) toggleInstance(state, item.id, "2026-12-14");
  assert.equal(submitWeek(state, periodId, "2026-12-14").ok, true);
  const secondApproval = approvePending(state, periodId, "2026-12-14", "2026-12-14T18:00:00Z", "");
  assert.equal(secondApproval.ok, true);
  assert.equal(secondApproval.merged, true);
  assert.equal(secondApproval.delta.choreKr, 120);
  assert.equal(secondApproval.delta.bonusKr, 50);
  assert.equal(secondApproval.delta.amountKr, 170);
  assert.equal(state.payouts.length, 1, "Samles i samme ubetalte utbetaling");
  assert.equal(secondApproval.payout.amountKr, 250);
  assert.equal(secondApproval.payout.choreKr, 200);
  assert.equal(secondApproval.payout.bonusKr, 50);
  assert.equal(secondApproval.payout.detail.length, 3);
  assert.equal(secondApproval.payout.thanks, "Bra start!", "Eksisterende takk beholdes når ny takk er tom");

  // Forelderen betaler den første delen, og barnet sender inn de siste 4 oppgavene fredag.
  markPaid(state, secondApproval.payout.id, "2026-12-15T10:00:00Z");
  for (const item of open()) toggleInstance(state, item.id, "2026-12-16");
  const lastSubmit = submitWeek(state, periodId, "2026-12-16");
  assert.equal(lastSubmit.ok, true);
  assert.equal(lastSubmit.remainingOpen, 0);
  assert.equal(state.periods[periodId].requirementsFrozen, true);

  const thirdApproval = approvePending(state, periodId, "2026-12-16", "2026-12-16T18:00:00Z", "Hel uke!");
  assert.equal(thirdApproval.ok, true);
  assert.equal(thirdApproval.merged, false, "Betalt utbetaling endres ikke; ny rad opprettes");
  assert.equal(thirdApproval.payout.bonusKr, 0, "Bonus gis aldri to ganger i samme uke");
  assert.equal(thirdApproval.payout.amountKr, 170);
  assert.equal(state.payouts.length, 2);
  assert.equal(streakInfo(state, "2026-12-16").streak, 1);
});

test("engangsoppgaver fra foreldre (1.70.0): enkel, felles, sletting, neste uke og streak", () => {
  const state = blankState();
  const child2 = upsertChild(state, {
    name: "Maja",
    anchorDate: state.children[0].anchorDate,
    cycleDays: state.children[0].cycleDays,
    stayDays: state.children[0].stayDays,
    bonusAmount: 0,
    bonusChores: 0,
    payerMode: "nils",
  }).child;
  materialize(state, "2026-12-12");
  const choreCountBefore = state.chores.length;
  assert.equal(openChildrenForOneOff(state, "2026-12-12").length, 2);

  // 1. Felles engangsoppgave for begge barna med åpen uke.
  const sharedRes = addOneOffChore(state, "2026-12-12", {
    title: "Klipp plenen",
    amountKr: "80",
    childId: null,
    instructions: "Også bak garasjen",
    doneCriteria: ["Klippet gresset", "Ryddet klipperen"],
  });
  assert.equal(sharedRes.ok, true);
  assert.equal(sharedRes.shared, true);
  assert.equal(sharedRes.instances.length, 2);
  assert.equal(state.chores.length, choreCountBefore, "Legges ikke til i faste oppgaver");

  // Når Fugl huker av, forsvinner oppgaven hos Maja (status = taken). Når Fugl angrer, åpnes den igjen.
  const fuglJob = sharedRes.instances.find((i) => i.childId === "fugl");
  const majaJob = sharedRes.instances.find((i) => i.childId === child2.id);
  assert.equal(toggleInstance(state, fuglJob.id, "2026-12-12").ok, true);
  assert.equal(majaJob.status, "taken");
  assert.equal(majaJob.takenBy, "fugl");
  assert.equal(toggleInstance(state, fuglJob.id, "2026-12-12").ok, true);
  assert.equal(majaJob.status, "open");
  assert.equal(majaJob.takenBy, null);

  // oneOffJobsFor samler felles ekstrajobb til én rad med canDelete = true før innsending.
  const jobs = oneOffJobsFor(state, "2026-12-12");
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].shared, true);
  assert.equal(jobs[0].canDelete, true);

  // Fjerning av åpen felles ekstrajobb fjerner radene hos begge barna.
  assert.equal(deleteOneOffChore(state, sharedRes.choreId).ok, true);
  assert.equal(oneOffJobsFor(state, "2026-12-12").length, 0);

  // 2. Personlig ekstrajobb for Fugl: bryter ikke streaken om den ikke gjøres, og kommer ikke neste uke.
  const singleRes = addOneOffChore(state, "2026-12-12", {
    title: "Vask bilen",
    amountKr: "60",
    childId: "fugl",
  });
  assert.equal(singleRes.ok, true);
  assert.equal(singleRes.shared, false);
  assert.equal(singleRes.instances.length, 1);

  // Fugl gjør alle faste oppgaver, men lar ekstrajobben stå åpen ved ukeslutt -> likevel hel uke (streak = 1)!
  const periodId = "fugl_2026-12-11";
  const regular = state.instances.filter((i) => i.periodId === periodId && !i.oneOff);
  for (const item of regular) toggleInstance(state, item.id, "2026-12-14");
  assert.equal(submitWeek(state, periodId, "2026-12-14").ok, true);
  assert.equal(approvePending(state, periodId, "2026-12-14", "2026-12-14T18:00:00Z").ok, true);

  // Neste uke starter: ekstrajobben er «missed» i gammel uke, bryter IKKE streak, og finnes IKKE i ny uke.
  materialize(state, "2026-12-26");
  assert.equal(singleRes.instances[0].status, "missed");
  assert.equal(streakInfo(state, "2026-12-26", "fugl").streak, 1);
  const nextWeekId = "fugl_2026-12-25";
  assert.equal(state.instances.some((i) => i.periodId === nextWeekId && i.oneOff), false, "Gjentar seg ikke neste uke");

  // Sendt inn / godkjent ekstrajobb kan ikke fjernes.
  const nextExtra = addOneOffChore(state, "2026-12-26", { title: "Bære ved", amountKr: "40", childId: "fugl" });
  assert.equal(nextExtra.ok, true);
  toggleInstance(state, nextExtra.instances[0].id, "2026-12-26");
  assert.equal(submitWeek(state, nextWeekId, "2026-12-26").ok, true);
  assert.equal(deleteOneOffChore(state, nextExtra.choreId).ok, false);
});

test("payerTotals oppsummerer måned, år, totalt og ubetalt per betaler (1.73.0)", () => {
  const state = payState();
  // Legg til utbetaling fra tidligere i år og fra i fjor.
  state.payouts.push(
    { id: "p-jan", childId: "fugl", periodId: "x-jan", amountKr: 100, bonusKr: 0, choreKr: 100, payer: "mamma", detail: [], paid: true, createdAt: "2026-01-10T10:00:00Z" },
    { id: "p-fjor", childId: "fugl", periodId: "x-fjor", amountKr: 200, bonusKr: 0, choreKr: 200, payer: "nils", detail: [], paid: true, createdAt: "2025-06-10T10:00:00Z" },
  );
  const all = payerTotals(state, "2026-12-16", null);
  assert.equal(all.monthLabel, "i desember");
  assert.equal(all.yearLabel, "i 2026");
  const nils = all.rows.find((r) => r.id === "nils");
  const mamma = all.rows.find((r) => r.id === "mamma");
  assert.ok(nils && mamma);
  assert.equal(nils.totalKr, nils.paidKr + nils.unpaidKr);
  assert.equal(mamma.totalKr, mamma.paidKr + mamma.unpaidKr);
  assert.ok(nils.totalKr > nils.yearKr, "Inkluderer utbetaling fra i fjor i totalt");
  assert.ok(mamma.yearKr > mamma.monthKr, "Inkluderer utbetaling fra januar i årssum");

  const onlyOla = payerTotals(state, "2026-12-16", "ola");
  assert.ok(onlyOla.total < all.total);
});

test("spontan påskjønnelse (giveBonus) slår seg sammen, teller mot sparemål og påvirker ikke ukebonus (1.73.0)", () => {
  const state = materialize(freshState("2026-12-11"), "2026-12-14");
  setGoal(state, "fugl", { title: "Sykkel", targetKr: 200 }, "2026-12-11T08:00:00Z");

  // Validering
  assert.equal(giveBonus(state, "2026-12-14", { childId: "ingen", reason: "Bra", amountKr: 30 }).ok, false);
  assert.equal(giveBonus(state, "2026-12-14", { childId: "fugl", reason: "  ", amountKr: 30 }).ok, false);
  assert.equal(giveBonus(state, "2026-12-14", { childId: "fugl", reason: "a".repeat(81), amountKr: 30 }).ok, false);
  assert.equal(giveBonus(state, "2026-12-14", { childId: "fugl", reason: "Bra", amountKr: 0 }).ok, false);
  assert.equal(giveBonus(state, "2026-12-14", { childId: "fugl", reason: "Bra", amountKr: 10001 }).ok, false);
  assert.equal(giveBonus(state, "2026-12-14", { childId: "fugl", reason: "Bra", amountKr: 30, payer: "ukjent" }).ok, false);

  // Første bonus oppretter ny utbetaling
  const first = giveBonus(state, "2026-12-14", {
    childId: "fugl",
    reason: "Hjalp lillebror med leksene",
    amountKr: "30 kr",
    payer: "nils",
    thanks: "Så snilt!",
  }, "2026-12-14T15:00:00Z");
  assert.equal(first.ok, true);
  assert.equal(first.merged, false);
  assert.equal(first.payout.amountKr, 30);
  assert.equal(first.payout.bonusKr, 30);
  assert.equal(first.payout.choreKr, 0);
  assert.equal(spontaneousBonusKr(first.payout), 30);
  assert.equal(weeklyBonusKr(first.payout), 0);
  assert.equal(goalProgress(state, "fugl").earnedKr, 30);

  // Andre bonus til samme betaler i samme uke slår seg sammen
  const second = giveBonus(state, "2026-12-14", {
    childId: "fugl",
    reason: "Ryddet gangen",
    amountKr: 20,
    payer: "nils",
  }, "2026-12-14T16:00:00Z");
  assert.equal(second.ok, true);
  assert.equal(second.merged, true);
  assert.equal(second.payout.id, first.payout.id);
  assert.equal(second.payout.amountKr, 50);
  assert.equal(second.payout.detail.length, 2);
  assert.equal(second.payout.thanks, "Så snilt!", "Beholder forrige hilsen når ny er tom");

  // Bonus fra annen betaler oppretter egen utbetaling
  const otherPayer = giveBonus(state, "2026-12-14", {
    childId: "fugl",
    reason: "Bar ut søppel",
    amountKr: 25,
    payer: "mor",
  }, "2026-12-14T17:00:00Z");
  assert.equal(otherPayer.ok, true);
  assert.equal(otherPayer.merged, false);
  assert.equal(state.payouts.length, 2);
  assert.equal(goalProgress(state, "fugl").earnedKr, 75);

  // Barn uten perioder får syntetisk bonus-periode
  const freshNoPeriod = freshState("2026-12-11");
  const noPer = giveBonus(freshNoPeriod, "2026-12-14", { childId: "fugl", reason: "Snill", amountKr: 15 }, "2026-12-14T12:00:00Z");
  assert.equal(noPer.ok, true);
  assert.equal(noPer.payout.periodId, "bonus-fugl_2026-12-14");
});
