// Tester for varsler på telefonen (fra 1.30.0): krypteringen, signaturen og sendefunksjonen.
// Krypteringen sjekkes mot eksempelet i RFC 8291, vedlegg A, og dekrypteres med Node sin egen kode.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  base64url,
  encryptPayload,
  fromBase64url,
  MAX_PAYLOAD_BYTES,
  payloadFor,
  pushHostAllowed,
  sendPush,
  vapidAuthorization,
  vapidKeys,
} from "../supabase/functions/send-push/webpush.js";
import { createHandler } from "../supabase/functions/send-push/handler.js";
import { makeVapidKeys } from "./vapid-keys.mjs";

const text = (bytes) => new TextDecoder().decode(bytes);

// En telefon: nøkkelparet den lager når den abonnerer, og auth-hemmeligheten.
function phone(endpoint = "https://fcm.googleapis.com/fcm/send/abc123") {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    ecdh,
    subscription: {
      endpoint,
      p256dh: ecdh.getPublicKey().toString("base64url"),
      auth: randomBytes(16).toString("base64url"),
    },
  };
}

// Dekrypterer slik telefonen gjør (RFC 8291), med node:crypto i stedet for WebCrypto.
function decrypt(body, { ecdh, subscription }) {
  const data = Buffer.from(body);
  const salt = data.subarray(0, 16);
  const recordSize = data.readUInt32BE(16);
  const idLength = data[20];
  const asPublic = data.subarray(21, 21 + idLength);
  const sealed = data.subarray(21 + idLength);
  assert.equal(recordSize, 4096);
  assert.equal(idLength, 65);
  const uaPublic = Buffer.from(subscription.p256dh, "base64url");
  const shared = ecdh.computeSecret(asPublic);
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), uaPublic, asPublic]);
  const ikm = Buffer.from(hkdfSync("sha256", shared, Buffer.from(subscription.auth, "base64url"), info, 32));
  const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
  const decipher = createDecipheriv("aes-128-gcm", cek, nonce);
  decipher.setAuthTag(sealed.subarray(sealed.length - 16));
  const plain = Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - 16)), decipher.final()]);
  assert.equal(plain[plain.length - 1], 2, "siste post slutter med 0x02");
  return plain.subarray(0, plain.length - 1);
}

test("krypteringen gir nøyaktig eksempelet i RFC 8291, vedlegg A", async () => {
  const asPublic = fromBase64url("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8");
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: base64url(asPublic.slice(1, 33)),
    y: base64url(asPublic.slice(33)),
    d: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  };
  const localKeys = {
    privateKey: await crypto.subtle.importKey("jwk", jwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]),
    publicKey: await crypto.subtle.importKey("raw", asPublic, { name: "ECDH", namedCurve: "P-256" }, true, []),
  };
  const body = await encryptPayload(
    new TextEncoder().encode("When I grow up, I want to be a watermelon"),
    {
      p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
      auth: "BTBZMqHH6r4Tts7J_aSIgg",
    },
    { salt: fromBase64url("DGv6ra1nlYgDCS1FRnbzlw"), localKeys },
  );
  assert.equal(
    base64url(body),
    "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
  );
});

test("telefonen kan dekryptere varselet, og et nytt salt og nøkkelpar brukes hver gang", async () => {
  const device = phone();
  const message = { title: "Fugl har sendt inn uken", body: "2 oppgaver venter på godkjenning.", tab: "godkjenning", family_id: "f-1" };
  const first = await encryptPayload(payloadFor(message), device.subscription);
  const second = await encryptPayload(payloadFor(message), device.subscription);
  assert.notEqual(base64url(first.subarray(0, 16)), base64url(second.subarray(0, 16)), "nytt salt");
  assert.notEqual(base64url(first.subarray(21, 86)), base64url(second.subarray(21, 86)), "nytt nøkkelpar");
  assert.deepEqual(JSON.parse(text(decrypt(first, device))), {
    title: "Fugl har sendt inn uken",
    body: "2 oppgaver venter på godkjenning.",
    tab: "godkjenning",
    family: "f-1",
  });
});

test("varselet kortes, så det aldri blir for stort", async () => {
  const payload = payloadFor({ title: "T".repeat(500), body: "æ".repeat(2000), tab: "x".repeat(100) });
  const data = JSON.parse(text(payload));
  assert.equal(data.title.length, 120);
  assert.equal(data.body.length, 400);
  assert.equal(data.tab.length, 40);
  assert.equal(data.family, "");
  assert.ok(payload.length <= MAX_PAYLOAD_BYTES);
  await assert.rejects(encryptPayload(new Uint8Array(MAX_PAYLOAD_BYTES + 1), phone().subscription), /for langt/);
});

test("VAPID: JWT-en er signert med den hemmelige nøkkelen og gjelder push-tjenesten", async () => {
  const pair = makeVapidKeys();
  assert.match(pair.publicKey, /^[A-Za-z0-9_-]{87}$/);
  assert.match(pair.privateKey, /^[A-Za-z0-9_-]{43}$/);
  const keys = await vapidKeys(pair.publicKey, pair.privateKey);
  const now = Date.UTC(2026, 11, 14, 12);
  const header = await vapidAuthorization("https://web.push.apple.com/QGx-abc", keys, "mailto:hei@kryssav.no", now);
  const match = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/);
  assert.ok(match, header);
  assert.equal(match[4], pair.publicKey);
  assert.deepEqual(JSON.parse(Buffer.from(match[1], "base64url").toString()), { typ: "JWT", alg: "ES256" });
  assert.deepEqual(JSON.parse(Buffer.from(match[2], "base64url").toString()), {
    aud: "https://web.push.apple.com",
    exp: now / 1000 + 12 * 3600,
    sub: "mailto:hei@kryssav.no",
  });
  const point = Buffer.from(pair.publicKey, "base64url");
  const key = createPublicKey({
    key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") },
    format: "jwk",
  });
  const signature = Buffer.from(match[3], "base64url");
  assert.equal(signature.length, 64);
  assert.ok(verify("sha256", Buffer.from(`${match[1]}.${match[2]}`), { key, dsaEncoding: "ieee-p1363" }, signature));
});

test("VAPID: feil nøkler gir en tydelig feil", async () => {
  const pair = makeVapidKeys();
  await assert.rejects(vapidKeys("", pair.privateKey), /VAPID/);
  await assert.rejects(vapidKeys(pair.publicKey, ""), /VAPID_PRIVATE_KEY/);
  await assert.rejects(vapidKeys(pair.privateKey, pair.publicKey), /VAPID/);
  await assert.rejects(vapidKeys("ikke+base64", pair.privateKey), /base64url/);
});

test("bare kjente push-tjenester over https får varsler", () => {
  for (const ok of [
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com/wp/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/QGx",
    "https://wns2-db5p.notify.windows.com/w/?token=abc",
  ]) assert.equal(pushHostAllowed(ok), true, ok);
  for (const bad of [
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com:8443/fcm/send/abc",
    "https://evil.example/fcm.googleapis.com/",
    "https://fcm.googleapis.com.evil.example/x",
    "https://push.apple.com.evil.example/x",
    "https://notify.windows.com/x",
    "https://localhost/x",
    "https://127.0.0.1/x",
    "javascript:alert(1)",
    "",
    null,
  ]) assert.equal(pushHostAllowed(bad), false, String(bad));
});

test("sendPush sender kryptert med VAPID og TTL, og nekter ukjente adresser", async () => {
  const pair = makeVapidKeys();
  const keys = await vapidKeys(pair.publicKey, pair.privateKey);
  const device = phone("https://updates.push.services.mozilla.com/wpush/v2/xyz");
  const calls = [];
  const status = await sendPush(device.subscription, { title: "Hei", body: "Tekst" }, {
    keys,
    subject: "mailto:hei@kryssav.no",
    fetch: async (url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 201 });
    },
  });
  assert.equal(status, 201);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, device.subscription.endpoint);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers["Content-Encoding"], "aes128gcm");
  assert.equal(calls[0].init.headers.TTL, "86400");
  assert.match(calls[0].init.headers.Authorization, /^vapid t=.+, k=/);
  assert.equal(JSON.parse(text(decrypt(calls[0].init.body, device))).title, "Hei");

  const never = async () => assert.fail("skal ikke sende");
  assert.equal(await sendPush({ ...device.subscription, endpoint: "https://evil.example/x" }, {}, { keys, fetch: never }), 422);
  assert.equal(await sendPush({ ...device.subscription, p256dh: "AAAA" }, {}, { keys, fetch: never }), 422);
  const offline = await sendPush(device.subscription, {}, { keys, fetch: async () => { throw new Error("nett"); } });
  assert.equal(offline, 0);
});

// Sendefunksjonen med en falsk Supabase og falske push-tjenester.
function fakeEnv(values) {
  return (name) => values[name];
}

async function setup({ secret = "sb_secret_test", queue = [], pushStatus = {}, userOk = true, memberOk = true, forgetOk = true, ackOk = true, env = {} } = {}) {
  const pair = makeVapidKeys();
  const calls = [];
  const logs = [];
  const fetcher = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    const target = String(url);
    if (target.endsWith("/auth/v1/user")) return new Response(JSON.stringify({ id: "u" }), { status: userOk ? 200 : 401 });
    if (target.includes("/rest/v1/members?")) {
      return Response.json(memberOk ? [{ family_id: "f-1" }] : []);
    }
    if (target.endsWith("/rest/v1/rpc/push_take")) return Response.json(queue);
    if (target.endsWith("/rest/v1/rpc/push_ack")) {
      const acked = JSON.parse(init.body).p_ids.length;
      return ackOk ? Response.json(acked) : new Response("nei", { status: 500 });
    }
    if (target.endsWith("/rest/v1/rpc/push_forget")) {
      const removed = JSON.parse(init.body).p_endpoints.length;
      return forgetOk ? Response.json(removed) : new Response("nei", { status: 500 });
    }
    const status = pushStatus[target];
    if (status === "throw") throw new Error("nett");
    return new Response(null, { status: status ?? 201 });
  };
  const handler = createHandler({
    env: fakeEnv({
      SUPABASE_URL: "https://prosjekt.supabase.co/",
      SUPABASE_SECRET_KEYS: JSON.stringify({ default: secret }),
      SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: "sb_publishable_test" }),
      VAPID_PUBLIC_KEY: pair.publicKey,
      VAPID_PRIVATE_KEY: pair.privateKey,
      ...env,
    }),
    fetch: fetcher,
    log: (line) => logs.push(line),
  });
  return { handler, calls, logs };
}

const USER_TOKEN = "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1In0.c2lnbmF0dXI";

function post(headers = { authorization: USER_TOKEN, apikey: "sb_publishable_test" }) {
  return new Request("https://prosjekt.supabase.co/functions/v1/send-push", { method: "POST", headers, body: "{}" });
}

test("sendefunksjonen svarer på CORS og nekter uten innlogging eller familiemedlemskap", async () => {
  const { handler, calls } = await setup();
  const options = await handler(new Request("https://x/functions/v1/send-push", { method: "OPTIONS" }));
  assert.equal(options.status, 204);
  assert.match(options.headers.get("Access-Control-Allow-Headers"), /authorization/);
  assert.equal((await handler(new Request("https://x/", { method: "GET" }))).status, 405);
  assert.equal((await handler(post({}))).status, 401);
  assert.equal((await handler(post({ authorization: "Bearer sb_publishable_test" }))).status, 401);
  assert.equal(calls.length, 0, "ingen kall uten en JWT");
  const refused = await setup({ userOk: false });
  assert.equal((await refused.handler(post())).status, 401);
  assert.deepEqual(refused.calls.map((call) => call.url), ["https://prosjekt.supabase.co/auth/v1/user"]);
  assert.equal(refused.calls[0].init.headers.Authorization, USER_TOKEN);
  assert.equal(refused.calls[0].init.headers.apikey, "sb_publishable_test");

  // Innlogget bruker som ikke er medlem i noen familie (f.eks. anonym gjest), avvises med 403 før køen røres.
  const outsider = await setup({ memberOk: false });
  assert.equal((await outsider.handler(post())).status, 403);
  assert.equal(outsider.calls.some((call) => call.url.includes("push_take")), false);
});

test("påminnelsesjobben setter i gang en sending med en hemmelig nøkkel, uten innlogging (1.32.0)", async () => {
  const jobb = "sb_secret_jobb_fiktiv_nokkel_123";
  const named = await setup({ env: { SUPABASE_SECRET_KEYS: JSON.stringify({ default: "sb_secret_standard_fiktiv_456", jobb }) } });
  const response = await named.handler(post({ apikey: jobb }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sent: 0, failed: 0, removed: 0 });
  assert.equal(named.calls.some((call) => call.url.endsWith("/auth/v1/user")), false, "ingen innlogging trengs");
  assert.equal(named.calls.find((call) => call.url.endsWith("/rpc/push_take")).init.headers.apikey, "sb_secret_standard_fiktiv_456");

  // Den eldre service_role kan stå i apikey eller i Authorization.
  const legacy = "eyJlegacy.service.role.fiktiv";
  const old = await setup({ env: { SUPABASE_SECRET_KEYS: undefined, SUPABASE_SERVICE_ROLE_KEY: legacy } });
  assert.equal((await old.handler(post({ apikey: legacy, authorization: `Bearer ${legacy}` }))).status, 200);
  assert.equal((await old.handler(post({ authorization: `Bearer ${legacy}` }))).status, 200);
  assert.equal(old.calls.some((call) => call.url.endsWith("/auth/v1/user")), false);

  // En feil nøkkel, eller en som bare ligner, gir 401 uten noe kall.
  const wrong = await setup({ env: { SUPABASE_SECRET_KEYS: JSON.stringify({ default: jobb }) } });
  for (const headers of [{ apikey: "sb_secret_jobb_fiktiv_nokkel_124" }, { apikey: jobb.slice(0, -1) }, { apikey: `${jobb}x` }, { authorization: `Bearer ${jobb}x` }]) {
    assert.equal((await wrong.handler(post(headers))).status, 401, JSON.stringify(headers));
  }
  assert.equal(wrong.calls.length, 0);

  // Den offentlige nøkkelen i apikey og en innlogget bruker går som før gjennom Supabase Auth.
  const user = await setup({ env: { SUPABASE_SECRET_KEYS: JSON.stringify({ default: jobb }) } });
  assert.equal((await user.handler(post())).status, 200);
  assert.equal(user.calls[0].url, "https://prosjekt.supabase.co/auth/v1/user");
});

test("sendefunksjonen sier fra når nøklene mangler, uten å hente køen", async () => {
  const { handler, calls, logs } = await setup({ env: { VAPID_PRIVATE_KEY: undefined } });
  const response = await handler(post());
  assert.equal(response.status, 503);
  assert.equal(calls.some((call) => call.url.includes("push_take")), false);
  assert.match(logs.join("\n"), /VAPID/);
});

test("sendefunksjonen sender køen, bekrefter leverte/permanente med push_ack, sletter døde abonnementer og logger bare antall", async () => {
  const fcm = phone("https://fcm.googleapis.com/fcm/send/en");
  const gone = phone("https://updates.push.services.mozilla.com/wpush/v2/to");
  const offline = phone("https://web.push.apple.com/tre");
  const message = { title: "Hemmelig Tittel", body: "Hemmelig tekst", tab: "godkjenning", family_id: "f-1" };
  const queue = [
    { id: 101, ...fcm.subscription, ...message },
    { id: 102, ...gone.subscription, ...message },
    { id: 103, ...offline.subscription, ...message },
    { id: 104, endpoint: "https://evil.example/fire", p256dh: fcm.subscription.p256dh, auth: fcm.subscription.auth, ...message },
  ];
  const { handler, calls, logs } = await setup({
    queue,
    pushStatus: { [gone.subscription.endpoint]: 410, [offline.subscription.endpoint]: "throw" },
  });
  const response = await handler(post());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(await response.json(), { sent: 1, failed: 3, removed: 2 });

  const take = calls.find((call) => call.url.endsWith("/rpc/push_take"));
  assert.equal(take.init.headers.apikey, "sb_secret_test");
  assert.equal(take.init.headers.Authorization, undefined, "sb_secret_ sendes bare i apikey");
  // 101 (201), 102 (410 permanent), 104 (422 permanent) bekreftes; 103 (nettverksfeil 0) blir stående for nytt forsøk.
  const ack = calls.find((call) => call.url.endsWith("/rpc/push_ack"));
  assert.deepEqual(JSON.parse(ack.init.body).p_ids.sort((a, b) => a - b), [101, 102, 104]);
  const forget = calls.find((call) => call.url.endsWith("/rpc/push_forget"));
  assert.deepEqual(JSON.parse(forget.init.body).p_endpoints.sort(), [gone.subscription.endpoint, "https://evil.example/fire"].sort());
  assert.equal(calls.some((call) => call.url.startsWith("https://evil.example")), false, "ukjent adresse får ingen forespørsel");

  const sentToFcm = calls.find((call) => call.url === fcm.subscription.endpoint);
  assert.deepEqual(JSON.parse(text(decrypt(sentToFcm.init.body, fcm))), {
    title: "Hemmelig Tittel", body: "Hemmelig tekst", tab: "godkjenning", family: "f-1",
  });
  const log = logs.join("\n");
  assert.match(log, /1 sendt, 3 feilet, 2 fjernet/);
  assert.doesNotMatch(log, /Hemmelig|fcm\.googleapis|mozilla|apple|evil|f-1/);
});

test("sendefunksjonen bruker den eldre service_role-nøkkelen i begge hodene, og en tom kø logger ingenting", async () => {
  const { handler, calls, logs } = await setup({
    env: { SUPABASE_SECRET_KEYS: undefined, SUPABASE_SERVICE_ROLE_KEY: "eyJlegacy.service.role" },
  });
  const response = await handler(post());
  assert.deepEqual(await response.json(), { sent: 0, failed: 0, removed: 0 });
  const take = calls.find((call) => call.url.endsWith("/rpc/push_take"));
  assert.equal(take.init.headers.apikey, "eyJlegacy.service.role");
  assert.equal(take.init.headers.Authorization, "Bearer eyJlegacy.service.role");
  assert.equal(JSON.parse(take.init.body).p_limit, 200);
  assert.deepEqual(logs, []);
});

test("sendefunksjonen svarer 502 når køen ikke finnes, og 500 uten adresse eller nøkkel", async () => {
  const pair = makeVapidKeys();
  const broken = createHandler({
    env: fakeEnv({ SUPABASE_URL: "https://p.supabase.co", SUPABASE_SECRET_KEYS: "{\"default\":\"sb_secret_x\"}", VAPID_PUBLIC_KEY: pair.publicKey, VAPID_PRIVATE_KEY: pair.privateKey }),
    fetch: async (url) => {
      const target = String(url);
      if (target.endsWith("/auth/v1/user")) return Response.json({ id: "u" });
      if (target.includes("/rest/v1/members?")) return Response.json([{ family_id: "f-1" }]);
      return new Response("ukjent funksjon", { status: 404 });
    },
    log: () => {},
  });
  assert.equal((await broken(post())).status, 502);
  const empty = createHandler({ env: fakeEnv({}), fetch: async () => assert.fail("skal ikke kalle"), log: () => {} });
  assert.equal((await empty(post())).status, 500);
});

test("index.ts gir handler.js til Deno.serve og leser bare miljøet", () => {
  const source = readFileSync(new URL("../supabase/functions/send-push/index.ts", import.meta.url), "utf8");
  assert.match(source, /import \{ createHandler \} from "\.\/handler\.js";/);
  assert.match(source, /Deno\.serve\(createHandler\(\{ env: \(name: string\) => Deno\.env\.get\(name\) \}\)\);/);
  // Ingen pakker fra nett: funksjonen bruker bare WebCrypto og fetch.
  for (const file of ["index.ts", "handler.js", "webpush.js"]) {
    const code = readFileSync(new URL(`../supabase/functions/send-push/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(code, /from "(npm|jsr|https?):/, file);
  }
});
