// KryssAv — Web Push uten pakker (fra 1.30.0). Brukes av sendefunksjonen send-push hos Supabase (Deno),
// og testes med Node (scripts/push.test.mjs). Begge har WebCrypto i globalThis.crypto.
//
// Varselet krypteres for telefonen etter RFC 8291 (aes128gcm), så Apple, Google og Mozilla ikke kan lese det.
// Forespørselen signeres etter RFC 8292 (VAPID) med appens hemmelige nøkkel, så bare KryssAv kan sende til
// abonnementene appen har laget.

const encoder = new TextEncoder();

// Høyst så mange byte i varselet før kryptering. Push-tjenestene tar rundt 4 kB, og hodet og nøkkelen tar 103.
export const MAX_PAYLOAD_BYTES = 3000;
// Så lenge prøver push-tjenesten å levere et varsel til en telefon som er av (sekunder).
export const TTL_SECONDS = 24 * 60 * 60;
// Bare disse push-tjenestene får varsler (som sjekken i supabase/schema.sql). Ellers kunne en konto
// lagret en hvilken som helst adresse og fått funksjonen til å sende forespørsler dit.
const PUSH_HOST = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;

export function pushHostAllowed(endpoint) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.port === "" && PUSH_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

export function base64url(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64url(text) {
  if (typeof text !== "string" || !/^[A-Za-z0-9_-]*$/.test(text) || text.length % 4 === 1) {
    throw new Error("ugyldig base64url");
  }
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "===".slice((base64.length + 3) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function concat(...parts) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

async function hkdf(salt, ikm, info, length) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, length * 8));
}

// Nøklene fra scripts/vapid-keys.mjs: den offentlige som et ukomprimert punkt (65 byte) og den hemmelige
// som tallet d (32 byte), begge i base64url. Gir nøkkelen som signerer og den offentlige teksten til k=.
export async function vapidKeys(publicKey, privateKey) {
  let point;
  let secret;
  try {
    point = fromBase64url(publicKey);
    secret = fromBase64url(privateKey);
  } catch {
    throw new Error("VAPID-nøklene er ikke base64url");
  }
  if (point.length !== 65 || point[0] !== 4) throw new Error("VAPID_PUBLIC_KEY er ikke en offentlig P-256-nøkkel");
  if (secret.length !== 32) throw new Error("VAPID_PRIVATE_KEY er ikke en hemmelig P-256-nøkkel");
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: base64url(point.slice(1, 33)),
    y: base64url(point.slice(33)),
    d: base64url(secret),
    ext: false,
  };
  const signKey = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return { publicKey, signKey };
}

// Authorization-hodet for én push-tjeneste. aud er tjenestens opphav, og det gjelder i 12 timer (høyst 24).
export async function vapidAuthorization(endpoint, keys, subject, now = Date.now()) {
  const header = base64url(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = base64url(encoder.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 60 * 60,
    sub: subject,
  })));
  const unsigned = `${header}.${claims}`;
  // WebCrypto gir r og s etter hverandre (64 byte), slik ES256 i en JWT skal ha det.
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.signKey, encoder.encode(unsigned)));
  return `vapid t=${unsigned}.${base64url(signature)}, k=${keys.publicKey}`;
}

// Krypterer varselet for ett abonnement (RFC 8291, én post). options.salt og options.localKeys er bare for
// testene, som sjekker mot eksempelet i RFC-en. Ellers lages et nytt nøkkelpar og et nytt salt hver gang.
export async function encryptPayload(plaintext, subscription, options = {}) {
  const uaPublic = fromBase64url(subscription.p256dh);
  const authSecret = fromBase64url(subscription.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 4) throw new Error("p256dh er ikke en offentlig P-256-nøkkel");
  if (authSecret.length < 16) throw new Error("auth er for kort");
  if (plaintext.length > MAX_PAYLOAD_BYTES) throw new Error("varselet er for langt");
  const salt = options.salt || crypto.getRandomValues(new Uint8Array(16));
  const local = options.localKeys
    || await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(encoder.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, encoder.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  // 0x02 betyr siste post. Ingen ekstra utfylling.
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, concat(plaintext, new Uint8Array([2]))));
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  return concat(header, asPublic, sealed);
}

// Teksten i varselet. Det samme leser sw.js. Lange tekster kortes, så varselet aldri blir for stort.
export function payloadFor(message) {
  const data = {
    title: String(message.title || "KryssAv").slice(0, 120),
    body: String(message.body || "").slice(0, 400),
    tab: String(message.tab || "").slice(0, 40),
    family: String(message.family_id || "").slice(0, 80),
  };
  return encoder.encode(JSON.stringify(data));
}

// Svaret når abonnementet ikke kan brukes: adressen er ikke en kjent push-tjeneste, eller nøklene er feil.
// Sendefunksjonen sletter det, som når push-tjenesten svarer 404 eller 410.
export const INVALID_SUBSCRIPTION = 422;

// Sender ett varsel. Gir statuskoden fra push-tjenesten, eller 0 når den ikke svarte.
export async function sendPush(subscription, message, { keys, subject, fetch: fetcher = fetch, now = Date.now() } = {}) {
  if (!pushHostAllowed(subscription.endpoint)) return INVALID_SUBSCRIPTION;
  let body;
  try {
    body = await encryptPayload(payloadFor(message), subscription);
  } catch {
    return INVALID_SUBSCRIPTION;
  }
  try {
    const response = await fetcher(subscription.endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidAuthorization(subscription.endpoint, keys, subject, now),
        TTL: String(TTL_SECONDS),
        Urgency: "normal",
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
      },
      body,
      signal: AbortSignal.timeout(10000),
    });
    response.body?.cancel?.().catch(() => {});
    return response.status;
  } catch {
    return 0;
  }
}
