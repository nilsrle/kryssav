import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { keyHeaders, restBase } from "./rest.mjs";

const sender = "hei@kryssav.no";
const recipient = "kontakt@kryssav.no";

// Bare fast tekst. Ingen fritekst, kontoer eller meldings-ID-er sendes til Netim.
export function sendNetim(password, ids, run = spawnSync) {
  if (!password || /[\r\n\0]/.test(password)) throw new Error("Kontroller NETIM_SMTP_PASSWORD");
  const test = ids === null;
  const digest = createHash("sha256").update(test ? new Date().toISOString() : JSON.stringify(ids)).digest("hex");
  const body = test ? "Dette er en test av e-postvarsler fra KryssAv. Ingen tilbakemeldinger er lest."
    : "Du har fått tilbakemelding i KryssAv. Åpne Supabase og se tabellen feedback i skjemaet kryssav_private.";
  const message = [
    `From: KryssAv <${sender}>`, `To: ${recipient}`,
    "Subject: " + (test ? "Test av e-postvarsler fra KryssAv" : "Ny tilbakemelding i KryssAv"),
    `Date: ${new Date().toUTCString()}`, `Message-ID: <feedback-${digest}@kryssav.no>`,
    "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64", "", ...Buffer.from(body).toString("base64").match(/.{1,76}/g), "",
  ].join("\r\n");
  const dir = mkdtempSync(join(tmpdir(), "kryssav-mail-"));
  const file = join(dir, "mail.eml");
  try {
    writeFileSync(file, message, { mode: 0o600 });
    // curl leser passordet fra stdin, aldri fra argumenter, fil eller arvet miljø.
    const escaped = password.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
    const result = run("curl", [
      "--disable", "--silent", "--config", "-", "--proto", "=smtps", "--tlsv1.2",
      "--connect-timeout", "25", "--max-time", "45", "--write-out", "tcp=%{time_connect};bytes=%{size_upload}", "--mail-from", sender, "--mail-rcpt", recipient,
      "--upload-file", file, "smtps://mail1.netim.hosting:465",
    ], { input: `user = "${sender}:${escaped}"\n`, env: { PATH: process.env.PATH }, timeout: 50000 });
    // Bare et dokumentert brudd før TCP-tilkobling kan utløse en ny test.
    if (result.status === 28 && /^tcp=0(?:\.0+)?;bytes=0$/.test(String(result.stdout))) {
      throw Object.assign(new Error("SMTP feilet (curl 28)"), { code: "NETIM_UNREACHABLE" });
    }
    if (result.status !== 0) throw new Error("SMTP feilet (curl " + (result.status ?? "ukjent") + ")");
  } finally {
    rmSync(file, { force: true });
    rmdirSync(dir);
  }
}

export async function notifyFeedback(env, request = fetch, send = sendNetim) {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, NETIM_SMTP_PASSWORD: password } = env;
  if (!url || !key) throw new Error("Supabase mangler");
  const rpc = async (name, data) => {
    const response = await request(restBase(url) + "/rpc/" + name, {
      method: "POST", headers: keyHeaders(key), body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000), redirect: "error",
    });
    if (!response.ok) throw new Error("Kallet feilet");
    return response;
  };
  const ids = await (await rpc("feedback_pending", {})).json();
  if (!Array.isArray(ids)) throw new Error("Uventet kø");
  if (!password) return "unconfigured";
  if (!ids.length) return;
  await send(password, ids);
  await rpc("feedback_ack", { p_ids: ids });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes("--test-mail")) {
      sendNetim(process.env.NETIM_SMTP_PASSWORD, null);
      console.log("Netim godtok testmeldingen til kontakt@kryssav.no.");
    } else if (await notifyFeedback(process.env) === "unconfigured") {
      console.warn("::warning::NETIM_SMTP_PASSWORD mangler. Eventuelle meldinger blir i køen.");
    }
  } catch (error) {
    const reason = /^SMTP feilet \(curl (\d+|ukjent)\)$/.test(error.message) ? error.message : "Kontroller oppsettet";
    if (error.code === "NETIM_UNREACHABLE") console.warn("::warning::Ingen TCP-forbindelse til Netim. Ingen e-post er sendt.");
    else console.error("::error::" + reason + ". Sjekk NETIM_SMTP_PASSWORD og Netim. Ubekreftede varsler prøves igjen.");
    process.exitCode = process.argv.includes("--test-mail") && error.code === "NETIM_UNREACHABLE" ? 75 : 1;
  }
}
