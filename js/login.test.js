import test from "node:test";
import assert from "node:assert/strict";
import { createLoginMemory, FAMILY_KEY } from "./login.js";
import { LOCAL_KEY, PAIRING_KEY } from "./storage.js";

function storage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}

test("barnet kommer tilbake til kodesteget etter omstart, helt til det avbrytes", () => {
  const browser = { localStorage: storage(), sessionStorage: storage() };
  const first = createLoginMemory({}, browser);
  first.setChildLogin(true);
  const sentAt = Date.now();
  first.rememberPending("barn@example.org", sentAt);
  const ui = {};
  const next = createLoginMemory(ui, { ...browser, sessionStorage: storage() });
  next.restorePending();
  assert.deepEqual(ui, { childLogin: true, pendingEmail: "barn@example.org", loginStep: "code", codeSentAt: sentAt });
  next.resetLogin();
  next.restorePending();
  assert.equal(ui.pendingEmail, "");
  assert.equal(ui.loginStep, "start");
  assert.equal(ui.codeSentAt, 0);
});

test("utlogging rydder familie, utkast og paring, men beholder prøvedata", () => {
  const browser = { localStorage: storage(), sessionStorage: storage() };
  const ui = { childId: "c", dressing: {}, missionDraft: {}, showOlder: new Set(["x"]) };
  const login = createLoginMemory(ui, browser);
  login.setChildLogin(true);
  for (const key of [FAMILY_KEY, PAIRING_KEY, LOCAL_KEY]) browser.localStorage.setItem(key, "x");
  login.forgetSignedIn();
  assert.equal(browser.localStorage.getItem(FAMILY_KEY), null);
  assert.equal(browser.localStorage.getItem(PAIRING_KEY), null);
  assert.equal(browser.localStorage.getItem(LOCAL_KEY), "x");
  assert.equal(ui.childLogin, false);
  assert.equal(ui.dressing, null);
  assert.equal(ui.missionDraft, null);
  assert.equal(ui.showOlder.size, 0);
});

test("innloggingssteget virker når lagring er blokkert", () => {
  const ui = { showOlder: new Set() };
  const login = createLoginMemory(ui, {});
  login.setChildLogin(true);
  login.rememberPending("a@example.org", Date.now());
  login.restorePending();
  assert.equal(ui.childLogin, true);
  login.forgetSignedIn();
  login.resetLogin();
  assert.equal(ui.loginStep, "start");
});
