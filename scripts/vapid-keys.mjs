// KryssAv — lager nøkkelparet for varsler på telefonen (VAPID, fra 1.30.0).
//
//   node scripts/vapid-keys.mjs
//
// Kjør det på din egen maskin. Skriptet bruker bare Node og sender ingenting noe sted.
// - VAPID_PUBLIC_KEY er offentlig. Den legges i js/config.js (vapidPublicKey) og som hemmelighet hos Supabase.
// - VAPID_PRIVATE_KEY er hemmelig. Den legges bare under Supabase → Edge Functions → Secrets.
//   Aldri i repoet, i en chat eller i en logg.
// Lag nye nøkler bare hvis den hemmelige er lekket. Da må alle trykke «Slå på varsler» på nytt.

import { generateKeyPairSync } from "node:crypto";
import { pathToFileURL } from "node:url";

export function makeVapidKeys() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const jwk = privateKey.export({ format: "jwk" });
  const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
  return { publicKey: point.toString("base64url"), privateKey: jwk.d };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const keys = makeVapidKeys();
  console.log("Den offentlige nøkkelen. Legg den i js/config.js som vapidPublicKey, og hos Supabase:");
  console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
  console.log("");
  console.log("Den hemmelige nøkkelen. Bare hos Supabase → Edge Functions → Secrets. Ikke del den:");
  console.log(`VAPID_PRIVATE_KEY=${keys.privateKey}`);
}
