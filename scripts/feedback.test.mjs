import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { notifyFeedback, sendNetim } from "./feedback.mjs";

const env = { SUPABASE_URL: "https://project.test", SUPABASE_SERVICE_ROLE_KEY: "demo-db", NETIM_SMTP_PASSWORD: 'demo-"\\mail' };
const ids = ["27000000-0000-0000-0000-000000000001", "27000000-0000-0000-0000-000000000002"];
function mock(queue) {
  const calls = [];
  const request = async (url, init) => {
    assert.equal(init.headers.apikey, "demo-db");
    assert.ok(!JSON.stringify(init).includes(JSON.stringify(env.NETIM_SMTP_PASSWORD)));
    calls.push({ url, body: JSON.parse(init.body) });
    if (url.endsWith("feedback_pending")) return Response.json(queue);
    assert.equal(url, "https://project.test/rest/v1/rpc/feedback_ack");
    return new Response(null, { status: 204 });
  };
  return { calls, request };
}
test("Tom kø og manglende passord sender og kvitterer ikke", async () => {
  const never = () => assert.fail("Uventet SMTP");
  const empty = mock([]);
  await notifyFeedback(env, empty.request, never);
  assert.equal(empty.calls.length, 1);
  const waiting = mock(ids);
  assert.equal(await notifyFeedback({ ...env, NETIM_SMTP_PASSWORD: "" }, waiting.request, never), "unconfigured");
  assert.equal(waiting.calls.length, 1);
});
test("Feil og tidsavbrudd i SMTP lar meldingene stå i kø", async () => {
  for (const status of [67, 28, null]) {
    const db = mock(ids);
    let path;
    await assert.rejects(notifyFeedback(env, db.request, (password, batch) =>
      sendNetim(password, batch, (_, args) => {
        path = args[args.indexOf("--upload-file") + 1];
        return { status, stderr: "privat informasjon" };
      })), /^Error: SMTP feilet \(curl (67|28|ukjent)\)$/);
    assert.equal(db.calls.length, 1);
    assert.ok(!existsSync(path));
  }
});
test("Ett fast varsel per gruppe, SMTP før kvittering, ingen sensitive data i argumenter", async () => {
  const db = mock(ids);
  const messages = [];
  const run = (cmd, args, options) => {
    assert.equal(cmd, "curl");
    assert.equal(args.at(-1), "smtps://mail1.netim.hosting:465");
    assert.equal(args[args.indexOf("--mail-from") + 1], "hei@kryssav.no");
    assert.equal(args[args.indexOf("--mail-rcpt") + 1], "kontakt@kryssav.no");
    assert.ok(!args.includes("--insecure"));
    assert.ok(!args.join(" ").includes("demo-"));
    assert.deepEqual(Object.keys(options.env), ["PATH"]);
    assert.equal(options.input, 'user = "hei@kryssav.no:demo-\\"\\\\mail"\n');
    const message = readFileSync(args[args.indexOf("--upload-file") + 1], "utf8");
    assert.match(message, /^From: KryssAv <hei@kryssav.no>\r\nTo: kontakt@kryssav.no\r\n/);
    const text = Buffer.from(message.split("\r\n\r\n")[1], "base64").toString();
    assert.doesNotMatch(message + text, /27000000-|demo-/);
    messages.push({ id: message.match(/Message-ID: (.*)/)[1], text });
    return { status: 0 };
  };
  await notifyFeedback(env, db.request, (password, batch) => {
    assert.equal(db.calls.length, 1);
    sendNetim(password, batch, run);
  });
  assert.equal(messages.length, 1);
  assert.match(messages[0].text, /tilbakemelding/);
  assert.deepEqual(db.calls[1].body, { p_ids: ids });
  sendNetim(env.NETIM_SMTP_PASSWORD, ids, run);
  assert.equal(messages[0].id, messages[1].id);
  sendNetim(env.NETIM_SMTP_PASSWORD, null, run);
  assert.match(messages[2].text, /Dette er en test/);
  assert.throws(() => sendNetim("a\nb", null, run), /NETIM_SMTP_PASSWORD/);
});

test("Kun tidsavbrudd før TCP og null sendte byte tillater ny SMTP-test", () => {
  for (const [status, stdout, safe] of [
    [28, "tcp=0.000000;bytes=0", true], [28, "tcp=0.175000;bytes=0", false],
    [28, "tcp=0.000000;bytes=223", false], [28, "", false], [67, "tcp=0;bytes=0", false],
  ]) {
    assert.throws(() => sendNetim("demo", null, () => ({ status, stdout: Buffer.from(stdout) })),
      err => (err.code === "NETIM_UNREACHABLE") === safe);
  }
});
