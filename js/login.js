import { PAIRING_KEY, readPendingLogin } from "./storage.js";

export const FAMILY_KEY = "kryssav-familie";
// Det telefonen husker om familien etter en innlogging. Det fjernes ved utlogging, så den neste som logger
// inn på telefonen, ikke får den forrige familien, det forrige barnet eller hvilke utbetalinger som er sett
// (CODE-04). Prøvedataene (LOCAL_KEY) og valget i prøvemodus («kryssav-rolle») er ikke familiens og blir stående.
// E-posten det er sendt en kode til (PENDING_KEY), glemmes også, både ved innlogging og utlogging.
const PENDING_KEY = "kryssav-innlogging";
const SIGNED_IN_KEYS = [FAMILY_KEY, "kryssav-barn", "kryssav-sett-utbetaling", PENDING_KEY, PAIRING_KEY];

// Kun veiledning. Etter Google-omdirigering og på velkomsten skal barnet fortsatt se barnets valg.
// Rettigheter og rolle kommer alltid fra Supabase.
const CHILD_LOGIN_KEY = "kryssav-innlogging-barn";

// Lagrer bare innloggingssteget og adressen, aldri koden.
export function createLoginMemory(ui, browser = globalThis) {
  function setChildLogin(child) {
    ui.childLogin = child;
    try {
      if (child) browser.sessionStorage.setItem(CHILD_LOGIN_KEY, "1");
      else browser.sessionStorage.removeItem(CHILD_LOGIN_KEY);
    } catch {
      // Nettleseren kan nekte lagring. Valget virker fortsatt på denne siden.
    }
  }

  function forgetSignedIn() {
    setChildLogin(false);
    for (const key of SIGNED_IN_KEYS) {
      try {
        browser.localStorage.removeItem(key);
      } catch {
        // Nettleseren kan nekte. Da blir verdien stående, som før.
      }
    }
    ui.dressing = null;
    ui.childId = null;
    ui.missionDraft = null;
    ui.tab = null;
    ui.preview = false;
    ui.paymentTarget = null;
    ui.showOlder.clear();
  }

  // Koden som er sendt på e-post, så steget med koden er der etter en omstart (se readPendingLogin).
  function rememberPending(email, sentAt) {
    try {
      browser.localStorage.setItem(PENDING_KEY, JSON.stringify({ email, sentAt, childLogin: ui.childLogin }));
    } catch {
      // Nettleseren kan nekte. Da starter innloggingen forfra etter en omstart, som før.
    }
  }

  function forgetPending() {
    try {
      browser.localStorage.removeItem(PENDING_KEY);
    } catch {
      // Se rememberPending.
    }
  }

  function restorePending() {
    let raw = null;
    try {
      raw = browser.localStorage.getItem(PENDING_KEY);
    } catch {
      return;
    }
    const pending = readPendingLogin(raw, Date.now());
    if (pending) {
      setChildLogin(!!pending.childLogin);
      Object.assign(ui, { loginStep: "code", pendingEmail: pending.email, codeSentAt: pending.sentAt });
    } else {
      if (raw !== null) forgetPending();
      try {
        ui.childLogin = browser.sessionStorage.getItem(CHILD_LOGIN_KEY) === "1";
      } catch {
        // Ingen lagret veiledning.
      }
    }
  }

  // Innloggingen er ferdig, eller avbrutt med «Logg ut». Neste gang starter den på forsiden.
  function resetLogin() {
    forgetPending();
    Object.assign(ui, { loginStep: "start", pendingEmail: "", codeSentAt: 0 });
  }

  return { setChildLogin, forgetSignedIn, rememberPending, forgetPending, restorePending, resetLogin };
}
