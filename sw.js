const CACHE = "kryssav-v232253243460018";
// Appens cacher heter kryssav-v og et tall. Før 1.16.0 het de fugl-v og et tall, og de slettes også.
// Andre apper på samme adresse (for eksempel andre GitHub Pages-sider på nilsrle.github.io) har
// sine egne cacher, og dem rører vi ikke (FUGL-05).
const OWN_CACHE = /^(kryssav|fugl)-v\d+$/;
// Tallet i ?v= er det samme som i CACHE og i index.html. Adressene lastes ned når workeren installeres,
// så appen starter uten nett.
const ASSETS = [
  "./",
  "./index.html",
  "./personvern.html",
  "./css/app.css?v=232253243460018",
  "./js/app.js?v=232253243460018",
  "./js/task-form.js?v=232253243460018",
  "./js/view-helpers.js?v=232253243460018",
  "./js/account-view.js?v=232253243460018",
  "./js/wardrobe-view.js?v=232253243460018",
  "./js/bird.js?v=232253243460018",
  "./js/wardrobe.js?v=232253243460018",
  "./js/login.js?v=232253243460018",
  "./js/config.js?v=232253243460018",
  "./js/live.js?v=232253243460018",
  "./js/logic.js?v=232253243460018",
  "./js/map.js?v=232253243460018",
  "./js/render.js?v=232253243460018",
  "./js/starter-packs.js?v=232253243460018",
  "./js/storage.js?v=232253243460018",
  "./fonts/dm-sans-5.3.1-latin.woff2",
  "./fonts/dm-sans-5.3.1-latin-ext.woff2",
  "./vendor/supabase-js-2.120.0.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/logo-liggende.png",
  "./icons/logo-staende.png",
];

// Så lenge venter siden på nettet før kopien brukes. Svaret fra nettet lagres likevel når det kommer.
const NETWORK_WAIT = 3000;

function isAppFile(url) {
  if (url.origin !== self.location.origin) return false;
  const path = url.pathname;
  return path.endsWith("/") || /\.(html|js|css|webmanifest|png|woff2)$/.test(path);
}

// Innholdet bak disse adressene endres aldri (PERF-11, fra 1.20.0). En ny versjon av appen har et nytt
// tall i ?v=, og en ny skrift eller et nytt bibliotek har et nytt filnavn. config.js er unntatt: den
// kan endres uten ny versjon, for eksempel når CAPTCHA slås på, og må da nå telefonene med en gang.
function isFixed(url) {
  const path = url.pathname;
  if (path.endsWith("/js/config.js")) return false;
  return url.searchParams.has("v") || /\/(fonts|vendor)\/[^/]+$/.test(path);
}

async function fromNetwork(request) {
  return fetch(new Request(request, { cache: "no-cache" }));
}

async function put(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(ASSETS.map(async (path) => {
        const response = await fromNetwork(path);
        if (!response.ok) throw new Error(`Kunne ikke hente ${path} (${response.status})`);
        await cache.put(path, response);
      }));
    } catch (error) {
      await caches.delete(CACHE).catch(() => {});
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => OWN_CACHE.test(key) && key !== CACHE).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Kopien først, med nøyaktig samme adresse. Mangler den, hentes filen og lagres.
async function cacheFirst(event) {
  const hit = await caches.match(event.request);
  if (hit) return hit;
  const response = await fetch(event.request);
  if (response.ok) event.waitUntil(put(event.request, response.clone()).catch(() => {}));
  return response;
}

// Kopien når nettet feiler. Forsiden er reserve bare når en side åpnes. Et skript eller stilark får ikke HTML.
async function fallback(request) {
  return (await caches.match(request, { ignoreSearch: true }))
    || (request.mode === "navigate" ? await caches.match("./") : null);
}

// Nettet først. Svarer det ikke innen NETWORK_WAIT, brukes kopien, og svaret fra nettet lagres når det kommer.
// Er cachen full eller ikke tilgjengelig, brukes svaret fra nettet likevel. Før 1.19.0 gikk det til
// reserven, og telefonen kunne få gammel JavaScript eller en feil (SW-01).
function networkFirst(event) {
  const network = fromNetwork(event.request);
  // Registrer bakgrunnsarbeidet før svaret sendes. Tidsgrensen gjelder bare nettet.
  event.waitUntil(network.then(response => {
    if (response.ok) return put(event.request, response.clone());
  }).catch(() => {}));
  return (async () => {
    let timer = null;
    const slow = new Promise((resolve) => {
      timer = setTimeout(resolve, NETWORK_WAIT, "slow");
    });
    try {
      const first = await Promise.race([network, slow]);
      if (first !== "slow") return first;
      return (await fallback(event.request)) || (await network);
    } catch {
      return (await fallback(event.request)) || Response.error();
    } finally {
      clearTimeout(timer);
    }
  })();
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (!isAppFile(url) || event.request.method !== "GET") return;
  if (event.request.mode !== "navigate" && isFixed(url)) {
    event.respondWith(cacheFirst(event).catch(async () => (await fallback(event.request)) || Response.error()));
    return;
  }
  event.respondWith(networkFirst(event));
});

// Varsler på telefonen (fra 1.30.0). Sendefunksjonen send-push sender { title, body, tab, family }, kryptert.
// Telefonen viser alltid et varsel når et kommer. Ellers kan Apple og Google stoppe abonnementet.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
  const title = text(data.title, 120) || "KryssAv";
  event.waitUntil(self.registration.showNotification(title, {
    body: text(data.body, 400),
    icon: "./icons/icon-192.png",
    lang: "nb",
    data: { tab: text(data.tab, 40), family: text(data.family, 80) },
  }));
});

// Et trykk på varselet åpner appen på riktig fane. Er appen åpen, får den beskjed og kommer fram.
// Ellers åpnes den med ?fane= og ?familie=, som app.js leser ved oppstart.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  // queue_reminders sender samme fane som ved innsending. Bruk tittelen fra
  // payerReminders ved klikk, også for varsler som kom før oppdateringen.
  const tab = data.tab === "godkjenning" && event.notification.title === "Ukelønn som ikke er betalt"
    ? "penger" : data.tab;
  const url = new URL("./", self.registration.scope);
  if (tab) url.searchParams.set("fane", tab);
  if (data.family) url.searchParams.set("familie", data.family);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = windows.find((client) => client.url.startsWith(self.registration.scope));
    if (open) {
      open.postMessage({ type: "kryssav-varsel", tab: tab || "", family: data.family || "" });
      return open.focus();
    }
    return self.clients.openWindow(url.href);
  })());
});
