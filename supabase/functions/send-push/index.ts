// KryssAv — sendefunksjonen for varsler på telefonen (fra 1.30.0). Se handler.js og README («Varsler på telefonen»).
// Legg den ut med «supabase functions deploy send-push --no-verify-jwt». Funksjonen sjekker selv at den som
// kaller, er logget inn, fordi den innebygde sjekken ikke forstår de nye nøklene (sb_publishable_ og sb_secret_).
// Hemmelighetene VAPID_PUBLIC_KEY og VAPID_PRIVATE_KEY legges inn under Edge Functions → Secrets.

import { createHandler } from "./handler.js";

Deno.serve(createHandler({ env: (name: string) => Deno.env.get(name) }));
