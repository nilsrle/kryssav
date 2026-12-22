import test from "node:test";
import assert from "node:assert/strict";
import { checkFeedback, checkSMTP } from "./check-feedback.mjs";

function fixture(message, conclusion = "success") {
  const run = { id: 17, conclusion: "success", html_url: "https://github.com/test" };
  const job = { id: 23, name: "remind", steps: [{ name: "Varsle om nye tilbakemeldinger", conclusion }] };
  return async path => {
    if (path.startsWith("actions/workflows/reminder.yml/runs?")) return { workflow_runs: [run] };
    if (path === "actions/runs/17/jobs") return { jobs: [job] };
    assert.equal(path, "check-runs/23/annotations?per_page=100");
    return message ? [{ message }] : [];
  };
}

test("Grønn påminnelsesjobb med manglende e-postoppsett gir feil", async () => {
  for (const key of ["FEEDBACK_RESEND_KEY", "NETIM_SMTP_PASSWORD"]) {
    await assert.rejects(checkFeedback(fixture(key + " mangler")), /e-postoppsettet/);
  }
  await assert.rejects(checkFeedback(fixture("", "skipped")), /Varslingssteget/);
  assert.equal((await checkFeedback(fixture(""))).id, 17);
});

test("SMTP-kontrollen ser forbi hoppede tester og fanger feil", async () => {
  const get = conclusion => async () => ({ workflow_runs: [{ conclusion: "skipped" }, { id: 7, conclusion }] });
  await assert.rejects(checkSMTP(get("failure")), /ikke bestått/);
  await assert.rejects(checkSMTP(get(null)), /ikke bestått/);
  assert.equal((await checkSMTP(get("success"))).id, 7);
});
