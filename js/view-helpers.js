export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[char]));
}

const e = escapeHtml;

export function notes(vm, extra = "") {
  const error = vm.error && vm.authView !== "denied" ? `<div class="note${extra}" role="alert">${e(vm.error)}</div>` : "";
  const ok = vm.notice ? `<div class="note ok${extra}" role="status">${e(vm.notice)}</div>` : "";
  return error + ok;
}

// Feil og beskjeder for et sted lenger ned på siden, så de synes uten å bla opp.
export function placedNotes(vm, place) {
  return vm.notePlace === place ? notes(vm, " placed") : "";
}

// Ikonene i menyene: barnets fra 1.23.0, de voksnes fra 1.23.5. Ikon over ordet, så fanene skilles
// uten å lese. Tegnet med currentColor, så de følger fargen på fanen. Fanen «oppdrag» heter Ekstra for barnet.
export const svgIcon = (paths) => `<svg class="dock-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
export const DOCK_ICONS = {
  oversikt: svgIcon(`<path d="M3 10 12 3l9 7v10H15v-7H9v7H3z"/>`),
  oppgaver: svgIcon(`<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 10l2.5 2.5L16 7"/><path d="M8 17h8"/>`),
  ekstra: svgIcon(`<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>`),
  meg: svgIcon(`<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>`),
  godkjenn: svgIcon(`<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>`),
  penger: svgIcon(`<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>`),
  uker: svgIcon(`<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>`),
  mer: svgIcon(`<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>`),
};
