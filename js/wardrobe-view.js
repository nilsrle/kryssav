import { escapeHtml as e, notes, placedNotes } from "./view-helpers.js";
import { birdMarkup } from "./bird.js";
import {
  validWardrobe, isFavorite, hasGarment, BIRD_GOALS, birdGoal,
  BIRD_PERSONALITIES, personalityId, birdClothes, GARMENTS, SLOTS,
} from "./logic.js";

function garmentGoal(g, progress, short = false) {
  if (g.metric === "missions") return short ? "Eget forslag" : "Foreslå en ekstraoppgave selv, gjør den og få den godkjent.";
  if (g.metric === "tasks") return short ? `${g.at} oppgaver` : `${progress.tasks} av ${g.at} godkjente oppgaver`;
  return short ? `${g.at} ${g.at === 1 ? "uke" : "uker"}` : `${progress.done} av ${g.at} ${g.at === 1 ? "hel uke" : "hele uker"}`;
}

export function dressingRoom(vm) {
  const { child, today, dressing } = vm;
  const { slot, auto } = dressing;
  const progress = vm.bird;
  if (dressing.settings) return birdCloset(child, vm);
  const clothes = auto ? birdClothes(null, progress) : dressing.clothes;
  const trial = GARMENTS.find(g => g.id === dressing.trying && g.slot === slot && !hasGarment(g, progress));
  const shown = trial ? { ...clothes, [slot]: trial.id } : clothes;
  const saved = !auto && isFavorite(child, clothes);
  const starred = dressing.favoriteChange ?? saved;
  const recall = !saved && validWardrobe(child.favorite, progress);
  const christmas = today.slice(5, 7) === "12";
  const wearing = GARMENTS.filter(g => clothes[g.slot] === g.id);
  const locked = wearing.filter(g => !hasGarment(g, progress));
  const visibleGarments = GARMENTS.filter(g => g.id !== "royal" || hasGarment(g, progress));
  const unlockedTotal = visibleGarments.filter(g => hasGarment(g, progress)).length;
  const options = [{ id: "", name: "Ingen", at: 0 },
    ...visibleGarments.filter(g => g.slot === slot)
      .sort((a, b) => Number(hasGarment(b, progress)) - Number(hasGarment(a, progress)))];
  const description = wearing.map(g => g.name).join(", ") || "Uten pynt";
  const stageSub = trial ? garmentGoal(trial, progress) : auto ? `Ukeantrekk · ${description}` : description;
  const goal = BIRD_GOALS.find(g => g.id === child.birdGoal);
  const saveLabel = vm.error ? "Prøv igjen" : dressing.favoriteChange === true ? "Bruk og lagre favoritt" :
    dressing.favoriteChange === false ? "Bruk og fjern favoritt" : "Bruk antrekket";
  return `<main class="dressing" data-notes="wardrobe">
    <div class="dress-header">
      <div class="dress-title">
        <div class="dress-title-group">
          <h1 id="dress-title" tabindex="-1">Garderoben</h1>
          <p class="tiny">${unlockedTotal} av ${visibleGarments.length} plagg åpnet</p>
        </div>
        <button type="button" class="text-btn" data-action="dress-cancel">Avbryt</button>
      </div>
      <div class="dress-stage">
        ${birdMarkup(shown, "calm", true)}
        <div role="status">
          <strong>${trial ? `Prøver ${trial.name.toLowerCase()}` : e(child.birdName || "Fuglen min")}</strong>
          <span>${e(stageSub)}</span>
        </div>
      </div>
      ${trial ? `<div class="trial-actions">
        <button type="button" class="text-btn" data-action="dress-back">Tilbake til antrekket</button>
        <button type="button" class="ghost" data-action="bird-goal" data-id="${goal === trial ? "" : trial.id}"
          aria-pressed="${goal === trial}">${goal === trial ? "Fjern plaggmål" : "Velg som plaggmål"}</button>
      </div>` : ""}
      ${placedNotes(vm, "wardrobe")}
    </div>
    <div class="dress-slots" role="group" aria-label="Velg kategori">
      ${Object.entries(SLOTS).map(([id, label]) => {
        const slotItems = visibleGarments.filter(g => g.slot === id);
        const slotOwned = slotItems.filter(g => hasGarment(g, progress)).length;
        return `<button type="button" data-action="dress-slot" data-id="${id}" aria-pressed="${id === slot}">
          <span class="slot-ico" aria-hidden="true">${({ head:"🧢", neck:"🧣", tail:"🎀", effect:"✨" })[id]}</span><span class="slot-name">${label}</span><small>${slotOwned}/${slotItems.length}</small></button>`;
      }).join("")}
    </div>
    <div class="garments count-${options.length}" role="group" aria-label="${SLOTS[slot]}">
      ${options.map(g => {
        const chosen = (trial ? trial.id : clothes[slot]) === g.id;
        const unavailable = !hasGarment(g, progress);
        return `<button type="button" class="${unavailable ? "locked" : ""}" data-action="dress-item" data-id="${g.id}" aria-pressed="${chosen}">
          ${birdMarkup({ [slot]: g.id }, "calm", true)}
          <strong>${g.name}</strong>
          <span>${unavailable ? chosen ? "Prøver" : `🔒 ${garmentGoal(g, progress, true)}` : chosen ? "✓ Valgt" : "Velg"}</span>
        </button>`;
      }).join("")}
    </div>
    ${locked.length ? `<div class="dress-locks" id="dress-locks">
      <p>Et plagg er ikke lenger tilgjengelig. Ta det av for å lagre.</p>
      ${locked.map(g => `<div><span>${g.name} · ${garmentGoal(g, progress)}</span>
        <button type="button" class="text-btn" data-action="dress-remove" data-id="${g.slot}" aria-label="Ta av ${g.name}">Ta av</button></div>`).join("")}
    </div>` : ""}
    <details class="dress-more"${dressing.more ? " open" : ""}>
      <summary>Flere valg</summary>
      <div class="stack">
        <button type="button" class="dress-auto" data-action="dress-auto" role="switch" aria-checked="${auto}">Bruk ukeantrekk automatisk</button>
        ${christmas ? '<button class="ghost" type="button" data-action="dress-christmas">Prøv juleantrekk</button>' : ""}
        ${recall ? '<button class="ghost" type="button" data-action="dress-recall">Prøv favoritten</button>' : ""}
        ${!auto && !locked.length && !trial ? `<button type="button" class="dress-star" data-action="dress-star" aria-pressed="${starred}">
          ${starred ? "★" : "☆"} ${saved ? "Favoritten min" : child.favorite ? "Bytt favoritt" : "Husk som favoritt"}
        </button>` : ""}
        <button class="ghost" type="button" data-action="dress-settings">Navn og personlighet</button>
      </div>
    </details>
    <div class="dress-goal${!trial && goal ? " active" : ""}">
      ${trial ? "" : goal ? `<span><strong>Plaggmål · ${goal.name}</strong></span>
        <button class="text-btn" type="button" data-action="bird-goal" data-id="">Velg automatisk</button>`
        : BIRD_GOALS.some(g => !hasGarment(g, progress)) ? '<p class="tiny">Trykk på et låst plagg for å prøve det eller velge det som mål.</p>' : ""}
    </div>
    <div class="dress-footer">
      ${trial ? `<p class="tiny">Du lagrer antrekket uten ${trial.name.toLowerCase()}.</p>` : ""}
      <button class="primary" type="button" data-action="dress-save" ${locked.length ? 'disabled aria-describedby="dress-locks"' : ""}>${saveLabel}</button>
    </div>
  </main>`;
}

function birdCloset(child, vm) {
  const current = personalityId(child.birdPersonality);
  return `<main class="dressing bird-closet" data-notes="wardrobe">
    <div class="dress-title">
      <h1 id="dress-title" tabindex="-1">Navn og personlighet</h1>
      <button type="button" class="text-btn" data-action="dress-return">Tilbake</button>
    </div>
    ${placedNotes(vm, "wardrobe")}
    <form class="stack" data-form="set-bird">
      <fieldset class="stack" aria-label="Fuglen min">
        <label class="field"><span>Hva heter fuglen?</span>
          <input name="birdName" maxlength="24" autocomplete="off" placeholder="Velg et navn" value="${e(child.birdName || "")}">
        </label>
        <fieldset class="personalities">
          <legend>Hvordan skal fuglen heie?</legend>
          ${Object.entries(BIRD_PERSONALITIES).map(([id, style]) => `
            <label class="personality">
              <input type="radio" name="personality" value="${id}" ${current === id ? "checked" : ""}>
              <span><strong>${style.label}</strong><small>${style.first ? `«${style.first[0]}»` : "Bare bevegelse, uten snakkebobler"}</small></span>
              ${birdMarkup("base", "calm", true)}
            </label>`).join("")}
        </fieldset>
        <label class="checkline"><input type="checkbox" name="quiet" ${child.birdQuiet ? "checked" : ""}>Slå av både bevegelse og heiarop på Oppgaver</label>
        <p class="tiny">Vil du skjule fuglen helt? Velg «Enkel visning» under Meg → Innstillinger.</p>
        <button type="submit" class="primary">Lagre fuglen</button>
      </fieldset>
    </form>
  </main>`;
}

export function birdGoalCard(child, progress) {
  const target = birdGoal(progress, child.birdGoal);
  if (!target) return '<p class="bird-target">Du har fått alle plaggene!</p>';
  const { garment: g, remaining, waiting } = target;
  const label = !remaining ? "Du fikk plagget!" : child.birdGoal === g.id ? "Mitt plaggmål" : "Neste plagg";
  const status = waiting ? "Venter på godkjenning" : !remaining ? "Klart til bruk" :
    g.metric === "missions" ? garmentGoal(g, progress) : g.metric === "tasks" ?
      `${remaining} ${remaining === 1 ? "godkjenning" : "godkjenninger"} igjen` :
      `${remaining} ${remaining === 1 ? "hel uke" : "hele uker"} igjen`;
  return `<p class="bird-target">${label} · <strong>${g.name}</strong><br>${status}</p>`;
}
