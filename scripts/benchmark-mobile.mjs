import { chromium } from "playwright-core";
import { LOCAL_KEY } from "../js/storage.js";
import { testSite } from "./browser-site.mjs";
import { history, today } from "./history-fixture.mjs";

const { server } = testSite();
const browser = await chromium.launch({ channel: "chrome" });
try {
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  const origin = "http://127.0.0.1:" + server.address().port;
  console.log("Chrome", browser.version(), "· 390 × 844 · 4× CPU-brems · lokal prøvemodus · ms");
  const sizes = [4, 52, 156, 260];
  const samples = new Map(sizes.map(weeks => [weeks, []]));
  // Ny kontekst uten appcache. Legg inn testhistorikken før navigasjonen starter.
  for (let round = 0; round < 8; round++) {
    for (const weeks of sizes) {
      const data = JSON.stringify(history(weeks));
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
        storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: LOCAL_KEY, value: data }] }] },
      });
      try {
        const page = await context.newPage();
        const session = await context.newCDPSession(page);
        await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        await page.addInitScript(() => {
          const observer = new MutationObserver(() => {
            if (!document.querySelector('[data-action="checklist"]')) return;
            observer.disconnect();
            requestAnimationFrame(() => requestAnimationFrame(() => performance.mark("oppgaver")));
          });
          observer.observe(document, { childList: true, subtree: true });
        });
        await page.goto(origin + "/?dato=" + today);
        await page.waitForFunction(() => performance.getEntriesByName("oppgaver").length, null, { timeout: 10000 });
        const ms = await page.evaluate(() => performance.getEntriesByName("oppgaver")[0].startTime);
        if (round) samples.get(weeks).push(Math.round(ms));
      } finally {
        await context.close();
      }
    }
  }
  console.table(sizes.map(uker => {
    const times = samples.get(uker).sort((a,b) => a-b);
    const state = history(uker);
    return { uker, oppgaver: state.instances.length, KiB: Math.round(Buffer.byteLength(JSON.stringify(state))/1024),
      min: times[0], median: times[3], maks: times.at(-1) };
  }));
} finally {
  await browser.close();
  server.close();
}
