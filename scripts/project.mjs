import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const read = file => readFileSync(file, "utf8");

export function projectStatus() {
  const release = read("CHANGELOG.md").match(/^## (\d+\.\d+\.\d+) – (.+)$/m);
  const db = read("js/storage.js").match(/export const DB_VERSION = "([\d.]+)"/);
  const cache = read("sw.js").match(/const CACHE = "(kryssav-v\d+)"/);
  const next = read("docs/prosjektplan.md").match(/^- \[ \] (.+)$/m);
  if (!release || !db || !cache) throw new Error("Fant ikke utgave, skjema eller cacheversjon.");
  return `# KryssAv · prosjektstatus

Oppdateres av \`npm run release\` fra endringsloggen, appen og prosjektplanen.

- Utgave i denne koden **${release[1]}** · ${release[2]}
- Forventet databaseskjema **${db[1]}**
- Hurtigbuffer \`${cache[1]}\`
- Neste forslag i planen: ${next?.[1] ?? "Ingen åpne forslag"}

[Produksjon](https://kryssav.no/) · [Endringer](../CHANGELOG.md) · [Plan](prosjektplan.md) · [Kodekart](kodekart.md) · [Publisering](publisering.md)

## Siste kjøringer på main

[![Tester](https://github.com/nilsrle/kryssav/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/nilsrle/kryssav/actions/workflows/test.yml)
[![Publisering med filkontroll](https://github.com/nilsrle/kryssav/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/nilsrle/kryssav/actions/workflows/pages.yml)

Kjør \`npm run status -- --live\` for å se GitHub-resultatene for akkurat din commit. Lokale endringer kan avvike fra produksjon.
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const status = projectStatus();
  if (process.argv.includes("--write")) {
    writeFileSync("docs/status.md", status);
  } else {
    console.log(status.split("\n").slice(4, 8).join("\n"));
    const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
    console.log(run("git", "log", "-1", "--oneline"));
    console.log(run("git", "status", "-sb"));
    if (process.argv.includes("--live")) {
      const runs = JSON.parse(run("gh", "run", "list", "--commit", run("git", "rev-parse", "HEAD"),
        "--json", "name,status,conclusion,url"));
      if (!runs.length) console.log("Ingen GitHub-kjøringer funnet for denne commiten.");
      for (const item of runs) console.log(item.name, item.conclusion || item.status, item.url);
    }
  }
}
