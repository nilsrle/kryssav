import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { setTimeout as wait } from "node:timers/promises";
import { listFiles } from "./build-site.mjs";

const curl = promisify(execFile);
async function download(path) {
  const { stdout } = await curl("curl", ["--fail", "--silent", "--show-error", "--max-time", "20",
    "https://kryssav.no/" + path], { encoding: "buffer", maxBuffer: 8 * 1024 * 1024 });
  return stdout;
}

// Sjekk den vanlige adressen og hver fil. Ved forsinket utrulling prøves bare avvikene på nytt.
export async function verify(files, get = download, delays = [3000, 7000, 15000]) {
  if (!files.has("index.html") || !files.has("sw.js")) throw new Error("Ufullstendig bygg");
  let pending = ["", ...files.keys()];
  for (const delay of [0, ...delays]) {
    if (delay) await wait(delay);
    const failures = [];
    for (let i = 0; i < pending.length; i += 5) {
      await Promise.all(pending.slice(i, i + 5).map(async path => {
        try {
          if (files.get(path || "index.html").equals(await get(path))) return;
        } catch {
          // HTTP-feil og tidsavbrudd teller også som avvik.
        }
        failures.push("/" + path);
      }));
    }
    if (!failures.length) return;
    pending = failures.map(path => path.slice(1));
  }
  throw new Error("Avvik på kryssav.no for " + pending.map(path => "/" + path).join(", "));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = new Map(listFiles("_site").map(path => [path, readFileSync("_site/" + path)]));
  await verify(files);
  console.log("kryssav.no samsvarer med bygget for forsiden og alle " + files.size + " filer.");
}
