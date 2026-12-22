import { tmpdir } from "node:os";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, resolve } from "node:path";
import { buildSite } from "./build-site.mjs";

export function testSite() {
  const out = mkdtempSync(resolve(tmpdir(), "kryssav-browser-"));
  const files = new Map();
  try {
    for (const path of buildSite(process.cwd(), out)) files.set("/" + path, readFileSync(resolve(out, path)));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
  // Bare testserveren bruker prøvemodus. Produksjonsfilene forblir urørt.
  files.set("/js/config.js", "window.KRYSSAV_CONFIG = {};");
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
    ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json" };
  const server = createServer((req, res) => {
    const path = req.url.split("?")[0].replace(/^\/$/, "/index.html");
    if (!files.has(path)) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": types[extname(path)] || "application/octet-stream" }).end(files.get(path));
  });
  return { files, server };
}
