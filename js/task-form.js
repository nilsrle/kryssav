import { MAX_TIMES, formatKr, guessIcon, parseAmountKr } from "./logic.js";

export function fieldChanged(field) {
  // Uten selected i HTML er det første valget standard.
  if (field.tagName === "SELECT") return field.selectedIndex !== Math.max(0, [...field.options].findIndex((option) => option.defaultSelected));
  if (field.type === "checkbox" || field.type === "radio") return field.checked !== field.defaultChecked;
  if (field.type === "file") return field.files?.length > 0;
  return field.value !== field.defaultValue;
}

export function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 720 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) {
        reject(new Error("Klarte ikke å behandle bildet."));
        return;
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      let quality = 0.72;
      let data = canvas.toDataURL("image/jpeg", quality);
      while (data.length > 180000 && quality > 0.4) {
        quality -= 0.08;
        data = canvas.toDataURL("image/jpeg", quality);
      }
      resolve(data);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Klarte ikke å lese bildet."));
    };
    image.src = url;
  });
}

export const taskSelector = 'form[data-form="save-chore"], form[data-form="choices"]';

// Les aktivt barn og oppgave på nytt når skjemaet endres.
export function createTaskForm(activeChild, currentChore) {
  const taskInitial = new WeakMap();

  function readChoreForm(form) {
    const data = new FormData(form);
    const old = currentChore();
    const childId = data.get("who") || null;
    return {
      id: old?.id,
      position: old?.position,
      title: data.get("title").trim(),
      amountKr: data.get("amount").trim(),
      times: Number(data.get("times")),
      doneCriteria: data.getAll("criterion").map(s => s.trim()).filter(Boolean),
      instructions: data.get("instructions").trim(),
      instructionImage: form.dataset.image || null,
      // Behold markeringen på gamle oppgaver så lenge den fortsatt passer.
      egetOmrade: !!old?.egetOmrade && !!childId && data.get("times") === "1",
      choiceGroup: old?.choiceGroup || null,
      choicePick: old?.choicePick || null,
      childId,
      icon: data.get("icon") || null,
    };
  }

  function taskValues(form) {
    if (form.dataset.form === "save-chore") return readChoreForm(form);
    return { ids: new FormData(form).getAll("option"), pick: Number(form.elements.pick.value) };
  }

  // Et gyldig hurtigutkast kan lagres med en gang, selv uten flere endringer.
  function canSaveTask(form) {
    return taskDirty(form) || (form.dataset.form === "save-chore" && !form.dataset.id && !!form.elements.namedItem("title").value.trim());
  }

  // Ved Tilbake gjenopprettes hurtigfeltene. Ved omlasting eller varsel går de tapt.
  function hasTaskDraft(form) {
    const draft = currentChore();
    return taskDirty(form) || (draft && !draft.id && (draft.title || draft.amountKr));
  }

  function taskDirty(form) {
    return taskInitial.get(form) !== JSON.stringify(taskValues(form));
  }

  function updateTask(form) {
    const choices = form.dataset.form === "choices";
    const field = choices ? form.elements.pick : form.elements.times;
    const output = form.querySelector("output");
    const prices = [...form.querySelectorAll("[name=option]:checked")].map(el => Number(el.dataset.price)).sort((a,b) => a-b);
    const max = choices ? Math.max(1, Math.min(20, prices.length - 1)) : MAX_TIMES;
    if (Number(field.value) > max) field.value = max;
    const n = Number(field.value);
    const counter = form.querySelector("[data-count]");
    if (counter) {
      counter.textContent = choices ? n : n === 1 ? "Én gang i uken" : `${n} ganger i uken`;
      form.querySelector('[data-step="-1"]').disabled = n <= 1;
      form.querySelector('[data-step="1"]').disabled = n >= max;
    }
    let valid = true;
    if (choices) {
      form.querySelector("[data-choice-error]").hidden = true;
      valid = prices.length >= 2;
      const sum = list => list.reduce((a,b) => a+b, 0);
      const low = sum(prices.slice(0,n)), high = sum(prices.slice(-n));
      output.textContent = valid ? `${activeChild()?.name || "Barnet"} velger ${n} av ${prices.length} oppgaver. ${low === high ? "" : low + "–"}${formatKr(high)} ved godkjenning.` : "Velg minst to oppgaver.";
    } else {
      const input = readChoreForm(form);
      const price = parseAmountKr(input.amountKr);
      form.elements.amount.setCustomValidity(price == null && input.amountKr ? "Skriv et helt beløp fra 0 til 10 000 kr." : "");
      form.elements.namedItem("title").setCustomValidity(input.title ? "" : "Gi oppgaven et navn.");
      const hint = form.querySelector("[data-shared]");
      if (hint) hint.hidden = !!input.childId;
      output.textContent = price == null ? "" : input.choiceGroup ? `${formatKr(price)} hvis oppgaven velges og godkjennes.` :
        `${n > 1 ? formatKr(price) + " × " + n + " = " : ""}${formatKr(price*n)} i uken ved godkjenning.`;
      output.hidden = price == null;
      form.querySelector('[data-action="icon-menu"]').textContent = input.icon || guessIcon(input.title);
      const count = input.doneCriteria.length;
      form.querySelector("[data-list-summary]").textContent = count ? `${count} ${count === 1 ? "punkt" : "punkter"}` : "Legg til punkter barnet kan krysse av";
      form.querySelector("[data-help-summary]").textContent = [input.instructions && "Forklaring", input.instructionImage && "Bilde"].filter(Boolean).join(" · ") || "Legg til hjelp for barnet";
      form.querySelector('[data-action="add-point"]').hidden = !form.querySelector("[data-list] [hidden]");
    }
    form.querySelector("[type=submit]").disabled = !valid || !canSaveTask(form) || !!form.dataset.loading;
  }

  function taskAction(form, button) {
    const action = button.dataset.action;
    if (action === "step") {
      const input = form.querySelector(".stepper input");
      if (!input) return true;
      input.value = Number(input.value) + Number(button.dataset.step);
    } else if (action === "icon-menu") {
      const panel = form.querySelector("#task-icons");
      if (!panel) return true;
      panel.hidden = !panel.hidden;
      button.setAttribute("aria-expanded", String(!panel.hidden));
    } else if (action === "add-point") {
      const row = form.querySelector("[data-list] [hidden]");
      if (!row) return true;
      row.hidden = false;
      row.querySelector("input")?.focus();
    } else if (action === "remove-point") {
      const rows = [...form.querySelectorAll("[data-list] .task-line:not([hidden])")];
      const index = rows.indexOf(button.parentElement);
      if (index < 0) return true;
      for (let i = index; i < rows.length; i++)
        rows[i].querySelector("input").value = rows[i+1]?.querySelector("input").value || "";
      rows.at(-1).hidden = true;
      updateTask(form);
      (rows.slice(0,-1)[index]?.querySelector("input") || form.querySelector('[data-action="add-point"]'))?.focus();
    } else return false;
    updateTask(form);
    return true;
  }

  function beginTask(form) {
    taskInitial.set(form, JSON.stringify(taskValues(form)));
    updateTask(form);
  }

  return { taskValues, readChoreForm, canSaveTask, hasTaskDraft, taskDirty, updateTask, taskAction, beginTask };
}
