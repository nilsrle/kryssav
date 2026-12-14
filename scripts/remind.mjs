// Påminnelsesjobben. Fra 1.29.0 sender den ingen varsler: ntfy er fjernet, og varsler på telefonen er
// ikke på plass ennå. Jobben gjør det som må skje også når ingen åpner appen:
// 1. maintain_periods lukker uker som er over, og lager de nye.
// 2. purge_deleted_families sletter for godt familier som ble slettet for mer enn sju dager siden.
// 3. reminder_ran lagrer når jobben kjørte. Foreldrene ser tidspunktet under Varsler.
import { publicError, restBase, restErrorHint, restFailure, restJson } from "./rest.mjs";

const url = process.env.SUPABASE_URL || "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!url || !key) {
  // En kjøring i Actions uten hemmeligheter skal bli rød, så ingen tror at jobben virker. En kjøring
  // lokalt gir bare en advarsel.
  const inActions = process.env.GITHUB_ACTIONS === "true";
  console.log(`::${inActions ? "error" : "warning"}::SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY mangler under Settings → Secrets and variables → Actions. Ukene er ikke lukket.`);
  process.exit(inActions ? 1 : 0);
}

const api = restBase(url);

// Loggen er offentlig (FUGL-03). En feil som ikke er fanget, skrives med publicError: operasjonen,
// HTTP-statusen og en kjent feilkode, aldri svarteksten. Kjøringen blir rød.
function fail(error) {
  console.log(`::error::Påminnelsen stoppet: ${publicError(error)}`);
  const hint = restErrorHint(error);
  if (hint) console.log(`::error::${hint}`);
  process.exit(1);
}
process.on("uncaughtException", fail);
process.on("unhandledRejection", fail);

async function rpc(name) {
  const response = await fetch(`${api}/rpc/${name}`, {
    method: "POST",
    body: "{}",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
  });
  if (!response.ok) throw await restFailure(`rpc/${name}`, response);
  if (response.status === 204) return null;
  return restJson(`rpc/${name}`, response);
}

// Feiler denne, blir kjøringen rød, og tidspunktet lagres ikke. Da får foreldrene en gul stripe etter tre timer.
await rpc("maintain_periods").catch(fail);

// Fra 1.12.0. Med en eldre database blir det en advarsel, og loggen sier hva som må gjøres.
// Loggen har bare tallet, aldri navn eller id-er.
const purged = await rpc("purge_deleted_families").catch((error) => {
  console.log(`::warning::Slettede familier er ikke slettet for godt. ${restErrorHint(error) || publicError(error)}`);
  return null;
});
if (typeof purged === "number" && purged > 0) {
  console.log(`Slettet for godt: ${purged} ${purged === 1 ? "familie" : "familier"}.`);
}

// OPS-03 (fra 1.14.0). Med en eldre database blir det bare en advarsel.
await rpc("reminder_ran").catch((error) => {
  console.log(`::warning::Tidspunktet for siste kjøring er ikke lagret. ${restErrorHint(error) || publicError(error)}`);
});

console.log("Ukene er oppdatert. Appen sender ingen varsler fra 1.29.0.");
