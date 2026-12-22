import test from "node:test";
import assert from "node:assert/strict";
import { notifyFeedback } from "./feedback.mjs";

const env = { SUPABASE_URL: "https://project.test", SUPABASE_SERVICE_ROLE_KEY: "demo-db", FEEDBACK_RESEND_KEY: "demo-mail" };
const ids = ["27000000-0000-0000-0000-000000000001"];
function mock(queue, status = 200) {
  const calls = [];
  const request = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    if (url.endsWith("feedback_pending")) return Response.json(queue);
    if (url.endsWith("feedback_ack")) return new Response(null, { status: 204 });
    return Response.json({ id: "mail" }, { status });
  };
  return { calls, request };
}
test("Tom kø sender ingenting. Manglende nøkkel og e-postfeil kvitterer aldri", async () => {
  const empty = mock([]);
  await notifyFeedback(env, empty.request);
  assert.equal(empty.calls.length, 1);
  const waiting = mock(ids);
  assert.equal(await notifyFeedback({ ...env, FEEDBACK_RESEND_KEY: "" }, waiting.request), "unconfigured");
  assert.equal(waiting.calls.length, 1);
  const failed = mock(ids, 503);
  await assert.rejects(notifyFeedback(env, failed.request));
  assert.ok(!failed.calls.some(c => c.url.endsWith("feedback_ack")));
});
test("Bare fast varsel til eieren, samme nøkkel ved nytt forsøk, kvittering etter sending", async () => {
  const { calls, request } = mock(ids);
  await notifyFeedback(env, request);
  await notifyFeedback(env, request);
  const [read, mail, ack] = calls;
  assert.equal(read.headers.apikey, "demo-db");
  assert.equal(mail.url, "https://api.resend.com/emails");
  assert.equal(mail.headers.Authorization, "Bearer demo-mail");
  assert.deepEqual(mail.body.to, ["kontakt@kryssav.no"]);
  assert.ok(!JSON.stringify(mail).includes(ids[0]));
  assert.ok(!JSON.stringify(mail).includes("demo-db"));
  assert.equal(mail.headers["Idempotency-Key"], calls[4].headers["Idempotency-Key"]);
  assert.match(ack.url, /feedback_ack$/);
  assert.deepEqual(ack.body.p_ids, ids);
});
