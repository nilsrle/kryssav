// KryssAv — kobling til Supabase.
// Project URL og den offentlige nøkkelen fra Supabase → Project Settings → API Keys.
// Både den nye publishable-nøkkelen (sb_publishable_...) og den eldre anon-nøkkelen (eyJ...) kan ligge her.
// De er ment å være i nettleseren. ALDRI lim inn secret- eller service_role-nøkkelen.
// codeLogin: true viser «Vis et tall» og feltet for koden fra en voksen under «Jeg er barn» på innloggingssiden,
// og «Tall» under Mer → Konto og personvern → «Legg til en person» (1.22.0, flyttet i 1.27.0).
// Slå på Anonymous Sign-Ins i Supabase → Authentication → Sign In / Providers først.
// turnstileSiteKey er den offentlige site key fra Cloudflare → Turnstile. Tom streng slår CAPTCHA av.
// Legg den inn og publiser FØR secret key limes inn i Supabase → Authentication → Attack Protection,
// ellers stopper Supabase all innlogging med e-post og kode. Secret key skal aldri ligge her.
// vapidPublicKey er den offentlige nøkkelen for varsler på telefonen (1.30.0). Lag nøklene med
// `node scripts/vapid-keys.mjs`. Den private nøkkelen legges bare i Supabase → Edge Functions → Secrets.
// Tom streng betyr at varsler ikke er satt opp. Se README under «Varsler på telefonen».
// Nøkkelen her hører sammen med VAPID_PRIVATE_KEY i Supabase. Byttes den ene, må den andre byttes også.
window.KRYSSAV_CONFIG = {
  supabaseUrl: "https://qjkeohhskmhglyeozoxo.supabase.co",
  supabaseAnonKey: "sb_publishable_UveDfzoDHSjepCYntsyW5w_WRDCAaHd",
  codeLogin: true,
  turnstileSiteKey: "0x4AAAAAAGhD04jTkiWrs0W0",
  vapidPublicKey: "BGwkEhUcjgF97dnf2KjJBU1r27oXaTkfpsc8ICQoTiDcMqiKtNvIIALc5OHUv9aSipVkRZkbU2EBTCSX59nTVMo",
};
