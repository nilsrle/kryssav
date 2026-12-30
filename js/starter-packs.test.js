import test from "node:test";
import assert from "node:assert/strict";
import { blankState, CHORE_ICONS, weekPotential } from "./logic.js";
import { PACK_AGES, STARTER_PACKS, applyStarterPack, packById, packForAge, packSummary } from "./starter-packs.js";

test("alder kobles til riktig oppgavepakke", () => {
  assert.equal(packForAge(""), null);
  assert.equal(packForAge(null), null);
  assert.equal(packForAge(0), null);
  assert.equal(packForAge(5).id, "5-7");
  assert.equal(packForAge(7).id, "5-7");
  assert.equal(packForAge(8).id, "8-10");
  assert.equal(packForAge(10).id, "8-10");
  assert.equal(packForAge(11).id, "11-13");
  assert.equal(packForAge(13).id, "11-13");
  assert.equal(packForAge(14).id, "14+");
  assert.equal(packForAge(17).id, "14+");
  assert.equal(PACK_AGES[0].value, 5);
  assert.equal(PACK_AGES[PACK_AGES.length - 1].value, 16);
});

test("alle alderspakker har gyldige ikoner, kriterier og forventede ukesummer", () => {
  const expected = {
    "5-7": { choreKr: 40, bonusKr: 10, totalKr: 50 },
    "8-10": { choreKr: 70, bonusKr: 10, totalKr: 80 },
    "11-13": { choreKr: 110, bonusKr: 20, totalKr: 130 },
    "14+": { choreKr: 160, bonusKr: 20, totalKr: 180 },
  };
  for (const pack of STARTER_PACKS) {
    assert.equal(packById(pack.id), pack);
    for (const chore of pack.chores) {
      assert.ok(CHORE_ICONS.includes(chore.icon), `${pack.id}/${chore.key} må bruke et støttet ikon`);
      assert.ok(chore.doneCriteria.length >= 2, `${pack.id}/${chore.key} må ha sjekkpunkter`);
      assert.ok(chore.instructions.length > 0, `${pack.id}/${chore.key} må ha beskrivelse`);
    }
    const summary = packSummary(pack);
    assert.equal(summary.choreKr, expected[pack.id].choreKr, `${pack.id} oppgavesum`);
    assert.equal(summary.bonusKr, expected[pack.id].bonusKr, `${pack.id} bonus`);
    assert.equal(summary.totalKr, expected[pack.id].totalKr, `${pack.id} total`);
  }
  assert.ok(packById("14+").chores.some((chore) => chore.title === "Vask av badet"));
});

test("applyStarterPack legger inn oppgaver, hverdagsplikter og bonus som samsvarer med weekPotential", () => {
  for (const pack of STARTER_PACKS) {
    const state = blankState("2026-12-30");
    state.chores = [];
    state.duties = [];
    state.children[0].bonusAmount = 0;
    state.children[0].bonusChores = 0;

    const result = applyStarterPack(state, state.children[0].id, { packId: pack.id });
    assert.equal(result.ok, true);
    assert.equal(result.addedDuties, pack.duties.length);
    const potential = weekPotential(state, state.children[0].id);
    assert.equal(potential.maxKr, result.summary.totalKr, `${pack.id} skal matche weekPotential`);
    assert.equal(potential.bonusKr, result.summary.bonusKr, `${pack.id} bonus skal matche weekPotential`);
  }
});

test("delvis valg løser opp valggruppe med én oppgave, tilpasser bonus og unngår duplikatplikter", () => {
  const state = blankState("2026-12-30");
  state.chores = [];
  state.duties = [{ id: "d-old", childId: state.children[0].id, title: "Holde eget rom ryddig", position: 0, active: true }];
  state.children[0].bonusAmount = 0;
  state.children[0].bonusChores = 0;

  const result = applyStarterPack(state, state.children[0].id, {
    age: 12,
    choreKeys: ["bad", "stovsug-gang"],
    dutyKeys: ["rom", "kjokken"],
    includeBonus: true,
  });
  assert.equal(result.ok, true);
  assert.equal(state.chores.length, 2);
  assert.equal(state.chores.find((c) => c.title === "Støvsuge stue og gang").choiceGroup, null, "Én oppgave alene skal ikke bli valggruppe");
  assert.equal(state.children[0].bonusAmount, 20);
  assert.equal(state.children[0].bonusChores, 2, "Bonuskravet senkes når færre enn 3 oppgaver velges");
  assert.equal(state.duties.length, 2, "Eksisterende plikt med samme navn dupliseres ikke");
  assert.equal(result.addedDuties, 1);
});

test("applyStarterPack uten bonus og ved tomt valg", () => {
  const state = blankState("2026-12-30");
  state.chores = [];
  state.duties = [];
  state.children[0].bonusAmount = 0;
  state.children[0].bonusChores = 0;

  assert.equal(applyStarterPack(state, state.children[0].id, { packId: "5-7", choreKeys: [], dutyKeys: [] }).ok, false);

  const res = applyStarterPack(state, state.children[0].id, {
    age: 6,
    choreKeys: ["sokker"],
    dutyKeys: [],
    includeBonus: false,
  });
  assert.equal(res.ok, true);
  assert.equal(state.children[0].bonusAmount, 0);
  assert.equal(state.children[0].bonusChores, 0);
  assert.equal(state.chores.length, 1);

  // Hvis bare plikter som allerede finnes blir valgt, gis tydelig beskjed i stedet for tom lagring.
  state.duties = [{ id: "d-1", childId: state.children[0].id, title: "Holde eget rom ryddig", position: 0, active: true }];
  const dupOnly = applyStarterPack(state, state.children[0].id, {
    age: 12,
    choreKeys: [],
    dutyKeys: ["rom"],
    includeBonus: false,
  });
  assert.equal(dupOnly.ok, false);
  assert.match(dupOnly.message, /finnes allerede/);
});
