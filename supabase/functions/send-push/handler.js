// KryssAv — sendefunksjonen send-push (fra 1.30.0). index.ts gir den til Deno.serve. Testene i
// scripts/push.test.mjs kaller den med en falsk fetch.
//
// Funksjonen tar ingen beskjed fra den som kaller den. Den henter det som ligger i køen (push_take i
// supabase/schema.sql), sender det til telefonene og sletter abonnementer som push-tjenesten sier er borte.
// Bare databasen bestemmer hva som sendes, og til hvem. Appen kaller funksjonen rett etter en handling som
// la noe i køen. Det som ikke ble sendt da, sendes neste gang funksjonen kalles. Er det eldre enn ett
// døgn, slettes det uten å sendes.
//
// Loggen viser bare antall og statuskoder, aldri adresser, navn eller tekst.

import { INVALID_SUBSCRIPTION, sendPush, vapidKeys } from "./webpush.js";

// Appen kaller funksjonen fra nettleseren (kryssav.no). Ingen informasjonskapsler brukes, så * er nok.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Så mange varsler sendes om gangen, og høyst så mange per kall.
const BATCH = 10;
const LIMIT = 200;

function reply(status, data) {
  return new Response(JSON.stringify(data), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

function namedKey(env, list, legacy) {
  try {
    const keys = JSON.parse(env(list) || "{}");
    if (typeof keys.default === "string" && keys.default) return keys.default;
  } catch {
    // Ikke JSON. Da brukes den eldre nøkkelen.
  }
  return env(legacy) || "";
}

// Alle de hemmelige nøklene funksjonen kjenner: de nye (SUPABASE_SECRET_KEYS, én per navn) og den eldre
// service_role. Påminnelsesjobben bruker en av dem (fra 1.32.0).
function secretKeys(env) {
  const keys = [];
  try {
    const named = JSON.parse(env("SUPABASE_SECRET_KEYS") || "{}");
    if (named && typeof named === "object") keys.push(...Object.values(named).filter((value) => typeof value === "string" && value));
  } catch {
    // Ikke JSON. Da finnes bare den eldre nøkkelen.
  }
  const legacy = env("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (legacy) keys.push(legacy);
  return keys;
}

// Sammenligner sha256 av verdiene, så tiden ikke sier hvor mye av nøkkelen som var riktig.
async function sameSecret(given, wanted) {
  const encode = (text) => new TextEncoder().encode(text);
  const [a, b] = await Promise.all([given, wanted].map((text) => crypto.subtle.digest("SHA-256", encode(text))));
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let index = 0; index < x.length; index += 1) diff |= x[index] ^ y[index];
  return diff === 0;
}

// Kalles funksjonen med en hemmelig nøkkel? Den nye står bare i apikey. Den eldre service_role kan også stå
// i Authorization.
async function calledWithSecret(request, env) {
  const given = [request.headers.get("apikey") || ""];
  const bearer = /^Bearer (\S+)$/.exec(request.headers.get("authorization") || "");
  if (bearer) given.push(bearer[1]);
  const keys = secretKeys(env);
  for (const value of given.filter((text) => text.length >= 20)) {
    for (const wanted of keys) {
      if (await sameSecret(value, wanted)) return true;
    }
  }
  return false;
}

// Den nye hemmelige nøkkelen (sb_secret_) sendes bare i apikey. Den eldre service_role er en JWT og sendes i begge.
function keyHeaders(key) {
  const headers = { apikey: key, "Content-Type": "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  return headers;
}

const FETCH_TIMEOUT_MS = 10000;

async function rpc(fetcher, base, key, name, body) {
  try {
    const response = await fetcher(`${base}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: keyHeaders(key),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      response.body?.cancel?.().catch(() => {});
      return { ok: false };
    }
    return { ok: true, data: await response.json() };
  } catch {
    return { ok: false };
  }
}

function transientStatus(status) {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}

export function createHandler({ env, fetch: fetcher = fetch, log = console.log, now = () => Date.now() }) {
  return async (request) => {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "POST") return reply(405, { error: "bruk POST" });

    const base = (env("SUPABASE_URL") || "").replace(/\/+$/, "");
    const secret = namedKey(env, "SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
    if (!base || !secret) return reply(500, { error: "mangler SUPABASE_URL eller nøkkelen" });

    // Bare en innlogget bruker som er med i en familie, eller påminnelsesjobben (en hemmelig nøkkel, fra
    // 1.32.0), kan sette i gang en sending. Supabase Auth sjekker innloggingen, og members sjekker medlemskap
    // slik at anonyme gjester uten familie ikke kan utløse sendinger (fra 1.62.0).
    if (!(await calledWithSecret(request, env))) {
      const authorization = request.headers.get("authorization") || "";
      if (!/^Bearer eyJ[\w-]*\.[\w-]+\.[\w-]+$/.test(authorization)) return reply(401, { error: "logg inn først" });
      const apikey = namedKey(env, "SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY") || request.headers.get("apikey") || "";
      const user = await fetcher(`${base}/auth/v1/user`, {
        headers: { apikey, Authorization: authorization },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      }).catch(() => null);
      if (!user || !user.ok) {
        user?.body?.cancel?.().catch(() => {});
        return reply(401, { error: "logg inn først" });
      }
      const userData = await user.json().catch(() => null);
      const userId = typeof userData?.id === "string" && userData.id ? userData.id : "";
      if (!userId) return reply(401, { error: "logg inn først" });
      const membership = await fetcher(
        `${base}/rest/v1/members?select=family_id&user_id=eq.${encodeURIComponent(userId)}&limit=1`,
        { headers: { apikey, Authorization: authorization }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
      ).catch(() => null);
      if (!membership || !membership.ok) {
        const status = membership?.status === 401 ? 401 : 502;
        membership?.body?.cancel?.().catch(() => {});
        return reply(status, { error: status === 401 ? "logg inn først" : "kunne ikke sjekke medlemskap" });
      }
      const rows = await membership.json().catch(() => null);
      if (!Array.isArray(rows) || rows.length === 0) return reply(403, { error: "ikke med i noen familie" });
    }

    let keys;
    try {
      keys = await vapidKeys(env("VAPID_PUBLIC_KEY") || "", env("VAPID_PRIVATE_KEY") || "");
    } catch {
      log("send-push: VAPID_PUBLIC_KEY eller VAPID_PRIVATE_KEY mangler eller er feil.");
      return reply(503, { error: "varsler er ikke satt opp" });
    }
    const subject = env("VAPID_SUBJECT") || "mailto:hei@kryssav.no";

    const taken = await rpc(fetcher, base, secret, "push_take", { p_limit: LIMIT });
    if (!taken.ok || !Array.isArray(taken.data)) {
      log("send-push: fant ikke køen. Er supabase/schema.sql 1.30.0 kjørt?");
      return reply(502, { error: "fant ikke køen" });
    }

    let sent = 0;
    let failed = 0;
    const gone = new Set();
    const seenIds = new Set();
    const retryIds = new Set();
    const statuses = {};
    for (let start = 0; start < taken.data.length; start += BATCH) {
      const batch = taken.data.slice(start, start + BATCH);
      const results = await Promise.all(batch.map((row) => sendPush(row, row, { keys, subject, fetch: fetcher, now: now() })));
      results.forEach((status, index) => {
        const row = batch[index];
        if (row.id != null) seenIds.add(row.id);
        statuses[status] = (statuses[status] || 0) + 1;
        if (status >= 200 && status < 300) {
          sent += 1;
          return;
        }
        failed += 1;
        if (row.id != null && transientStatus(status)) retryIds.add(row.id);
        // 404 og 410: telefonen har sluttet å abonnere. 422: adressen eller nøklene kan ikke brukes.
        if (status === 404 || status === 410 || status === INVALID_SUBSCRIPTION) gone.add(row.endpoint);
      });
    }

    const ackIds = [...seenIds].filter((id) => !retryIds.has(id));
    if (ackIds.length) {
      await rpc(fetcher, base, secret, "push_ack", { p_ids: ackIds });
    }

    let removed = 0;
    if (gone.size) {
      const forgot = await rpc(fetcher, base, secret, "push_forget", { p_endpoints: [...gone] });
      if (forgot.ok) removed = Number(forgot.data) || 0;
    }
    if (taken.data.length) log(`send-push: ${sent} sendt, ${failed} feilet, ${removed} fjernet. Svar: ${JSON.stringify(statuses)}`);
    return reply(200, { sent, failed, removed });
  };
}
