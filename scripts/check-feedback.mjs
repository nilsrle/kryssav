// Leser bare status fra GitHub. En grønn jobb kan fortsatt ha manglende e-postoppsett.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export async function checkSMTP(get) {
  const { workflow_runs: runs } = await get("actions/workflows/test-netim.yml/runs?branch=main&per_page=20");
  const run = runs.find(item => item.conclusion !== "skipped");
  if (!run) throw new Error("Ingen SMTP-test blant de siste 20 kjøringene.");
  if (run.conclusion !== "success") throw new Error("SMTP-testen er ikke bestått. " + run.html_url);
  return run;
}

export async function checkFeedback(get) {
  const { workflow_runs: runs } = await get("actions/workflows/reminder.yml/runs?branch=main&status=completed&per_page=1");
  const run = runs[0];
  if (!run) throw new Error("Ingen fullført påminnelsesjobb på main.");
  const { jobs } = await get("actions/runs/" + run.id + "/jobs");
  const job = jobs.find(item => item.name === "remind");
  const step = job?.steps.find(item => item.name === "Varsle om nye tilbakemeldinger");
  if (step?.conclusion !== "success") throw new Error("Varslingssteget mangler eller feilet. " + run.html_url);
  const notes = await get("check-runs/" + job.id + "/annotations?per_page=100");
  if (notes.some(note => /FEEDBACK_RESEND_KEY|NETIM_SMTP_PASSWORD/.test(note.message))) {
    throw new Error("Kontroller e-postoppsettet. Jobben rapporterte en feil eller advarsel. " + run.html_url);
  }
  if (notes.length >= 100 || run.conclusion !== "success") throw new Error("Sjekk kjøringen manuelt. " + run.html_url);
  return run;
}

export function githubGet(token = process.env.GITHUB_TOKEN || "", request = fetch) {
  const clean = String(token || "").trim();
  const headers = clean ? { Authorization: `Bearer ${clean}` } : {};
  return async path => {
    const response = await request("https://api.github.com/repos/nilsrle/kryssav/" + path,
      { headers, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("GitHub svarte med " + response.status);
    return response.json();
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const get = githubGet();
  for (const check of [checkSMTP, checkFeedback]) {
    try {
      const run = await check(get);
      console.log("Ingen kjent feil i", run.html_url, "fra", run.updated_at);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
  console.log("Kontroller datoene. Bare mottakeren kan bekrefte levering til innboksen.");
}
