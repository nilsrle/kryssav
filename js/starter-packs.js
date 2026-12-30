/**
 * Aldersbaserte oppgavepakker for nye familier og barn uten oppgaver (fra 1.68.0).
 * Ren domenelogikk uten DOM eller nettverk. Alderen brukes bare til å velge forslag og lagres ikke.
 */
import { childById, dutiesFor, saveChoreRow, upsertDuty } from "./logic.js";

export const PACK_AGES = [
  { value: 5, label: "5 år eller yngre" },
  { value: 6, label: "6 år" },
  { value: 7, label: "7 år" },
  { value: 8, label: "8 år" },
  { value: 9, label: "9 år" },
  { value: 10, label: "10 år" },
  { value: 11, label: "11 år" },
  { value: 12, label: "12 år" },
  { value: 13, label: "13 år" },
  { value: 14, label: "14 år" },
  { value: 15, label: "15 år" },
  { value: 16, label: "16 år eller eldre" },
];

export const STARTER_PACKS = [
  {
    id: "5-7",
    label: "5–7 år",
    tagline: "Første faste bidrag",
    minAge: 5,
    maxAge: 7,
    bonusAmount: 10,
    bonusChores: 3,
    chores: [
      {
        key: "bord",
        title: "Dekke på og rydde av bordet",
        amountKr: 5,
        times: 2,
        icon: "🍽️",
        doneCriteria: ["Tallerkener, glass og bestikk satt fram", "Ryddet av og tørket etter maten"],
        instructions: "Sett fram til alle før middag, og rydd av og tørk av bordet etterpå.",
      },
      {
        key: "oppvask-enkel",
        title: "Tømme bestikk og plast fra oppvaskmaskin",
        amountKr: 10,
        times: 1,
        icon: "🍽️",
        doneCriteria: ["Bestikk lagt i skuffen", "Kopper og bokser på plass"],
        instructions: "Tøm det du når fra oppvaskmaskinen og legg alt på rett sted.",
      },
      {
        key: "sokker",
        title: "Sortere sokker og legge på plass eget tøy",
        amountKr: 10,
        times: 1,
        icon: "👕",
        doneCriteria: ["Sokker samlet i par", "Rent tøy lagt i skuffen"],
        instructions: "Finn sokkepar fra klesvasken og legg dine egne rene klær i skuffen.",
      },
      {
        key: "handel",
        title: "Hjelpe til med handleposer og sette på plass",
        amountKr: 10,
        times: 1,
        icon: "🛒",
        doneCriteria: ["Poser båret inn", "Varer satt på plass"],
        instructions: "Hjelp til med å bære inn varer og sette tørrvarer og kjølevarer der de hører hjemme.",
      },
    ],
    duties: [
      { key: "rom-leker", title: "Rydde leker og klær fra gulvet på rommet" },
      { key: "skittentoy", title: "Legge skittentøy i skittentøyskurven" },
      { key: "matboks", title: "Skylle matboksen og pakke sekken" },
    ],
  },
  {
    id: "8-10",
    label: "8–10 år",
    tagline: "Ordentlig husarbeid",
    minAge: 8,
    maxAge: 10,
    bonusAmount: 10,
    bonusChores: 3,
    chores: [
      {
        key: "oppvask",
        title: "Ta ut av oppvaskmaskinen",
        amountKr: 10,
        times: 2,
        icon: "🍽️",
        doneCriteria: ["Alt satt på plass i skap", "Bestikk i skuffen"],
        instructions: "Tøm hele oppvaskmaskinen og sett tingene der de pleier å stå.",
      },
      {
        key: "stovsug",
        title: "Støvsuge stue eller eget rom",
        amountKr: 20,
        times: 1,
        icon: "🧹",
        doneCriteria: ["Under bordet", "Hjørner og tepper"],
        instructions: "Støvsug gulvet grundig, også under bordet og langs listene.",
      },
      {
        key: "soppel",
        title: "Gå ut med søppel og kildesortering",
        amountKr: 15,
        times: 1,
        icon: "🗑️",
        doneCriteria: ["Restavfall, plast og papp båret ut", "Ny pose i bøtta"],
        instructions: "Knyt sammen posene, bær ut til riktig dunk og sett inn ny pose.",
      },
      {
        key: "klaer",
        title: "Henge opp eller brette en klesvask",
        amountKr: 15,
        times: 1,
        icon: "🧺",
        doneCriteria: ["Hengt luftig eller brettet pent", "Lagt på plass"],
        instructions: "Rist klærne før du henger dem opp, eller brett tørt tøy og legg i riktig bunke.",
      },
    ],
    duties: [
      { key: "seng", title: "Re opp sengen" },
      { key: "sekk", title: "Pakke skolesekk og gymtøy kvelden før" },
      { key: "benk", title: "Tørke av kjøkkenbenken etter egen mat" },
    ],
  },
  {
    id: "11-13",
    label: "11–13 år",
    tagline: "Selvstendig ansvar",
    minAge: 11,
    maxAge: 13,
    bonusAmount: 20,
    bonusChores: 3,
    chores: [
      {
        key: "bad",
        title: "Vaske badet",
        amountKr: 35,
        times: 1,
        icon: "🛁",
        doneCriteria: ["Speil og vask rent", "Toalett vasket", "Søppel tømt"],
        instructions: "Vask speil, servant og toalett, heng opp håndkleet og tøm søppelet.",
      },
      {
        key: "oppvask",
        title: "Ta ut av oppvaskmaskinen",
        amountKr: 15,
        times: 2,
        icon: "🍽️",
        doneCriteria: ["Alt satt på plass", "Benken ryddet"],
        instructions: "Tøm maskinen, sett inn det som står på benken og tørk over.",
      },
      {
        key: "middag",
        title: "Lage et enkelt måltid eller hjelpe med middag",
        amountKr: 25,
        times: 1,
        icon: "🍳",
        doneCriteria: ["Avtalt mat laget", "Kjøkkenet ryddet etterpå"],
        instructions: "Avtal hva du skal lage eller hjelpe med, og rydd opp det du har brukt.",
      },
      {
        key: "stovsug-gang",
        title: "Støvsuge stue og gang",
        amountKr: 20,
        times: 1,
        icon: "🧹",
        choiceGroup: "Valgfri ukeoppgave",
        choicePick: 1,
        doneCriteria: ["Under sofa og bord", "Tepper og skogang støvsugd"],
        instructions: "Flytt unna sko og stoler, og støvsug både stue og gang.",
      },
      {
        key: "klesvask",
        title: "Kjøre og henge opp en klesvask",
        amountKr: 20,
        times: 1,
        icon: "🧺",
        choiceGroup: "Valgfri ukeoppgave",
        choicePick: 1,
        doneCriteria: ["Riktig program og temperatur", "Hengt opp til tørk"],
        instructions: "Sorter tøyet, sett på riktig vaskeprogram og heng opp når maskinen er ferdig.",
      },
    ],
    duties: [
      { key: "rom", title: "Holde eget rom ryddig" },
      { key: "egne-klaer", title: "Brette og legge på plass egne klær" },
      { key: "kjokken", title: "Rydde etter seg på kjøkkenet" },
    ],
  },
  {
    id: "14+",
    label: "14+ år",
    tagline: "Juniorpartner i hjemmet",
    minAge: 14,
    maxAge: 99,
    bonusAmount: 20,
    bonusChores: 3,
    chores: [
      {
        key: "familiemiddag",
        title: "Planlegge og lage familiemiddag",
        amountKr: 55,
        times: 1,
        icon: "🍳",
        doneCriteria: ["Rett avtalt på forhånd", "Servert til avtalt tid", "Kjøkkenet ryddet"],
        instructions: "Velg en rett sammen med en voksen, lag middagen til familien og rydd opp etterpå.",
      },
      {
        key: "bad-vask",
        title: "Vask av badet",
        amountKr: 45,
        times: 1,
        icon: "🛁",
        doneCriteria: ["Dusj eller badekar rengjort", "Speil, vask og toalett vasket", "Gulvet vasket"],
        instructions: "Gjør en grundig vask av hele badet, tøm søppelet og legg fram rent håndkle.",
      },
      {
        key: "familievask",
        title: "Ta en hel klesvask for familien",
        amountKr: 30,
        times: 1,
        icon: "🧺",
        doneCriteria: ["Sortert og vasket", "Tørket og brettet", "Lagt i riktig bunke"],
        instructions: "Kjør en vask fra skittentøyskurven, heng opp eller bruk tørketrommel, og brett tøyet.",
      },
      {
        key: "gulvvask",
        title: "Støvsuge og vaske gulv i fellesrom",
        amountKr: 30,
        times: 1,
        icon: "🧹",
        choiceGroup: "Valgfri ukeoppgave",
        choicePick: 1,
        doneCriteria: ["Støvsugd først", "Gulvet vasket rent"],
        instructions: "Støvsug gulvene i fellesrommene og gå over med fuktig mopp.",
      },
      {
        key: "handle",
        title: "Handle etter handleliste og sette på plass",
        amountKr: 30,
        times: 1,
        icon: "🛒",
        choiceGroup: "Valgfri ukeoppgave",
        choicePick: 1,
        doneCriteria: ["Alt på handlelisten kjøpt", "Kjølevarer satt rett inn"],
        instructions: "Ta med handlelisten på butikken, sjekk at alt blir med og rydd varene på plass hjemme.",
      },
    ],
    duties: [
      { key: "egen-vask", title: "Egen klesvask fra kurv til skap" },
      { key: "sengetoy", title: "Skifte eget sengetøy ved behov" },
      { key: "ryddig", title: "Holde rommet og kjøkkenbenken ryddig etter seg" },
    ],
  },
];

export function packById(id) {
  return STARTER_PACKS.find((pack) => pack.id === id) || null;
}

export function packForAge(age) {
  const years = Number(age);
  if (!Number.isFinite(years) || years <= 0) return null;
  if (years <= 7) return STARTER_PACKS[0];
  if (years <= 10) return STARTER_PACKS[1];
  if (years <= 13) return STARTER_PACKS[2];
  return STARTER_PACKS[3];
}

// Velger oppgaver fra pakken. Hvis bare én oppgave i en valggruppe er valgt, blir den en vanlig fast oppgave.
function resolveSelection(pack, selection = {}) {
  const choreSet = selection.choreKeys ? new Set(selection.choreKeys) : null;
  const dutySet = selection.dutyKeys ? new Set(selection.dutyKeys) : null;
  const pickedChores = pack.chores.filter((chore) => !choreSet || choreSet.has(chore.key));
  const pickedDuties = pack.duties.filter((duty) => !dutySet || dutySet.has(duty.key));

  const groupSizes = new Map();
  for (const chore of pickedChores) {
    if (chore.choiceGroup) groupSizes.set(chore.choiceGroup, (groupSizes.get(chore.choiceGroup) || 0) + 1);
  }
  const chores = pickedChores.map((chore) => {
    const keepGroup = chore.choiceGroup && (groupSizes.get(chore.choiceGroup) || 0) >= 2;
    return keepGroup ? chore : { ...chore, choiceGroup: null, choicePick: null };
  });
  return { chores, duties: pickedDuties, includeBonus: selection.includeBonus !== false };
}

// Beregner antall oppgaver, ukentlig sum og bonus for det som er huket av i pakken.
export function packSummary(pack, selection = {}) {
  if (!pack) return { choreCount: 0, slotCount: 0, choreKr: 0, bonusKr: 0, bonusNeed: 0, totalKr: 0, dutyCount: 0 };
  const { chores, duties, includeBonus } = resolveSelection(pack, selection);
  let slotCount = 0;
  let choreKr = 0;
  const grouped = new Map();
  for (const chore of chores) {
    if (chore.choiceGroup) {
      if (!grouped.has(chore.choiceGroup)) grouped.set(chore.choiceGroup, []);
      grouped.get(chore.choiceGroup).push(chore);
    } else {
      const times = chore.times || 1;
      slotCount += times;
      choreKr += chore.amountKr * times;
    }
  }
  for (const list of grouped.values()) {
    const pick = Math.min(list[0].choicePick || 1, list.length);
    const highest = list.map((item) => item.amountKr).sort((a, b) => b - a).slice(0, pick);
    slotCount += pick;
    choreKr += highest.reduce((sum, kr) => sum + kr, 0);
  }
  const bonusNeed = includeBonus && pack.bonusAmount > 0 && slotCount > 0 ? Math.min(pack.bonusChores || 3, slotCount) : 0;
  const bonusKr = bonusNeed ? pack.bonusAmount : 0;
  return {
    choreCount: chores.length,
    slotCount,
    choreKr,
    bonusKr,
    bonusNeed,
    totalKr: choreKr + bonusKr,
    dutyCount: duties.length,
  };
}

// Legger inn valgt alderspakke for et barn. Hoppes over hvis ingenting er valgt.
export function applyStarterPack(state, childId, selection = {}) {
  const child = childById(state, childId);
  if (!child) return { ok: false, message: "Fant ikke barnet." };
  const pack = selection.packId ? packById(selection.packId) : packForAge(selection.age);
  if (!pack) return { ok: false, message: "Velg en alder for å legge til en oppgavepakke." };

  const { chores, duties, includeBonus } = resolveSelection(pack, selection);
  if (!chores.length && !duties.length) {
    return { ok: false, message: "Velg minst én oppgave eller hverdagsplikt." };
  }

  let addedChores = 0;
  for (const chore of chores) {
    const saved = saveChoreRow(state, {
      childId: child.id,
      title: chore.title,
      amountKr: chore.amountKr,
      times: chore.times || 1,
      icon: chore.icon,
      doneCriteria: [...chore.doneCriteria],
      instructions: chore.instructions,
      choiceGroup: chore.choiceGroup || null,
      choicePick: chore.choicePick || null,
    });
    if (!saved.ok) return saved;
    addedChores += saved.chores.length;
  }

  const existingDuties = new Set(dutiesFor(state, child.id).map((duty) => duty.title.trim().toLowerCase()));
  let addedDuties = 0;
  for (const duty of duties) {
    if (existingDuties.has(duty.title.trim().toLowerCase())) continue;
    const saved = upsertDuty(state, { childId: child.id, title: duty.title });
    if (!saved.ok) return saved;
    existingDuties.add(duty.title.trim().toLowerCase());
    addedDuties += 1;
  }

  if (addedChores === 0 && addedDuties === 0) {
    return { ok: false, message: "Alle valgte forslag finnes allerede på listen." };
  }

  const summary = packSummary(pack, selection);
  if (includeBonus && summary.bonusKr > 0) {
    child.bonusAmount = summary.bonusKr;
    child.bonusChores = summary.bonusNeed;
  }
  return { ok: true, pack, addedChores, addedDuties, summary };
}
