import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { keyHeaders, restBase } from "./rest.mjs";

// Denne jobben mottar bare ID-er. Ingen tekst eller kontodata går til e-posttjenesten.
export async function notifyFeedback(env, request = fetch) {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, FEEDBACK_RESEND_KEY: mail } = env;
  if (!url || !key) throw new Error("Supabase mangler");
  const post = async (endpoint, headers, data) => {
    const response = await request(endpoint, { method: "POST", headers, body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000), redirect: "error" });
    if (!response.ok) throw new Error("Kallet feilet");
    return response;
  };
  const rpc = (name, data) => post(restBase(url) + "/rpc/" + name, keyHeaders(key), data);
  const ids = await (await rpc("feedback_pending", {})).json();
  if (!Array.isArray(ids)) throw new Error("Uventet kø");
  if (!mail) return "unconfigured";
  if (!ids.length) return;
  const digest = createHash("sha256").update(JSON.stringify(ids)).digest("hex");
  const response = await post("https://api.resend.com/emails", {
    Authorization: "Bearer " + mail, "Content-Type": "application/json", "Idempotency-Key": "feedback-" + digest,
  }, {
    from: "KryssAv <varsler@varsler.kryssav.no>", to: ["kontakt@kryssav.no"],
    subject: "Ny tilbakemelding i KryssAv",
    text: "Du har fått tilbakemelding i KryssAv. Åpne Supabase og se tabellen feedback i skjemaet kryssav_private.",
  });
  if (!(await response.json()).id) throw new Error("Uten kvittering");
  await rpc("feedback_ack", { p_ids: ids });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (await notifyFeedback(process.env) === "unconfigured") {
      console.warn("::warning::FEEDBACK_RESEND_KEY mangler. Varsling er ikke aktivert. Eventuelle meldinger blir i køen.");
    }
  } catch {
    console.error("::error::Kontroller tilbakemeldingskøen, FEEDBACK_RESEND_KEY og avsenderdomenet. Ubekreftede varsler prøves igjen.");
    process.exitCode = 1;
  }
}
