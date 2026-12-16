// Oppdater kildefilene slik at lokal server og GitHub Pages bruker samme versjon.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_FILES, SITE_DIRS, listFiles } from "./build-site.mjs";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const modules = SITE_FILES.filter(file => file.endsWith(".js") && file.startsWith("js/"));
const styles = SITE_FILES.filter(file => file.endsWith(".css"));

function replaceOnce(source, pattern, value) {
  if (source.match(pattern)?.length !== 1) throw new Error("Forventet ett treff for " + pattern);
  return source.replace(pattern, () => value);
}

function render(source, version) {
  const url = file => "./" + file + "?v=" + version;
  const imports = Object.fromEntries(modules.map(file => ["./" + file, url(file)]));
  const map = "\n  " + JSON.stringify({ imports }, null, 2).replaceAll("\n", "\n  ") + "\n  ";
  const hash = createHash("sha256").update(map).digest("base64");
  const links = modules.filter(file => file !== "js/config.js")
    .map(file => '  <link rel="modulepreload" href="' + url(file) + '">\n').join("");
  const update = html => html.replace(/((?:href|src)="\.\/(?:js|css)\/[^"?]+)\?v=\d+"/g, '$1?v=' + version + '"');
  let index = replaceOnce(update(source["index.html"]), /<script type="importmap">[\s\S]*?<\/script>/g,
    '<script type="importmap">' + map + '</script>');
  index = replaceOnce(index, /'sha256-[^']+'/g, "'sha256-" + hash + "'");
  index = replaceOnce(index, /(?:  <link rel="modulepreload" href="[^"]+">\r?\n)+/g, links);
  let sw = replaceOnce(source["sw.js"], /const CACHE = "kryssav-v\d+";/g, 'const CACHE = "kryssav-v' + version + '";');
  const assets = [...styles, ...modules].map(file => '  "' + url(file) + '",\n').join("");
  sw = replaceOnce(sw, /(?:  "\.\/(?:css|js)\/[^"]+",\r?\n)+/g, assets);
  return { "index.html": index, "personvern.html": update(source["personvern.html"]), "sw.js": sw };
}

export function prepareAssets(dir = root) {
  const files = [...SITE_FILES, ...SITE_DIRS.flatMap(folder =>
    listFiles(join(dir, folder)).map(file => folder + "/" + file))].sort();
  const source = Object.fromEntries(["index.html", "personvern.html", "sw.js"].map(file =>
    [file, readFileSync(join(dir, file), "utf8")]));
  // Fjern tidligere versjon og hash fra grunnlaget før ny versjon beregnes.
  const neutral = render(source, 0);
  const digest = createHash("sha256");
  for (const file of files) {
    const bytes = neutral[file] ?? readFileSync(join(dir, file));
    digest.update(file + "\0" + Buffer.byteLength(bytes) + "\0").update(bytes);
  }
  const version = digest.digest().readUIntBE(0, 6);
  const output = render(source, version);
  return { version, output, changed: Object.keys(output).filter(file => output[file] !== source[file]) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { version, output, changed } = prepareAssets();
  for (const file of changed) writeFileSync(join(root, file), output[file]);
  console.log("kryssav-v" + version, changed.length ? changed.join(", ") : "Ingen endringer");
}
