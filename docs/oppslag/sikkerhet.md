# Sikkerhet og testkrav

[Åpne kodekartet](../kodekart.md)

## Sikkerhet

- `js/config.js` skal bare ha Project URL, offentlig nøkkel (`sb_publishable_...` eller eldre anon `eyJ...`), `codeLogin`, `turnstileSiteKey` og `vapidPublicKey`. Secret key for Turnstile og den private nøkkelen for varsler (`VAPID_PRIVATE_KEY`) ligger bare i Supabase.
- Ingen skal bli med i en familie uten å svare ja (SEC-06). Ikke la `claim_membership` eller en trigger legge inn medlemskap fra `allowed_emails`.
- Et barn med alt som hører til, og en hel familie, slettes i `delete_child` og `delete_family`. Begge sjekker at kontoen er forelder i familien. `families` har ingen regel for `delete` i RLS, og skal ikke få det. En familie slettes for godt bare i `purge_deleted_families`, sju dager etter `delete_family`.
- En kode for å bli med lagres aldri i klartekst, og `join_codes` skal ikke kunne leses av noen innlogget bruker. Endres reglene for koder, må grensene for feil forsøk beholdes.
- Det samme gjelder paringstallet og `pairings`. Telefonen blir aldri med i en familie før noen har trykket «Ja» på den (`confirm_pairing`), og feil tall teller i `code_attempts`.
- En konto uten e-post (innlogget med kode) skal aldri bli forelder eller opprette en familie.
- Aldri legg `service_role`, `sb_secret_` eller en hemmelig nøkkel i frontend, repo eller logger.
- `SUPABASE_SERVICE_ROLE_KEY` hører bare hjemme som GitHub Actions-hemmelighet for `scripts/remind.mjs` og `scripts/feedback.mjs`. Fra 1.32.0 sender jobben den også til `send-push`, som sammenligner den med nøklene Supabase gir funksjonen (`SUPABASE_SECRET_KEYS` og `SUPABASE_SERVICE_ROLE_KEY`). Loggen skriver den aldri.
- Passordet til hei@kryssav.no ligger i Supabase → Authentication → SMTP Settings og GitHub Actions som `NETIM_SMTP_PASSWORD`. Ved bytte må begge oppdateres. Gi kun SMTP-steg tilgang. Aldri logg passord, SMTP-dialog eller rå feilsvar.
- `GITHUB_TOKEN` til workeren hører bare hjemme som hemmelighet i Cloudflare. Den skal bare ha «Actions: Read and write» på dette repoet. Workeren sender aldri `test = "true"`, og den skal aldri få nøkkelen til Supabase.
- Ikke svekk RLS for å få en lagring til å virke. Fiks rollen eller feilmeldingen.
- Barn skal ikke kunne godkjenne, endre beløp eller skrive hele tabellen.
- Bare `approve_week` godkjenner, og bare den og `send_back` endrer en vurdering (FUGL-02). De setter `fugl.review` til uken. `guard_instance` stopper en forelder som med vanlig lagring endrer status, beløp eller uke på en godkjent oppgave, åpner en oppgave som er «ikke gjort», eller godkjenner selv. Ikke slipp en forelder forbi `guard_instance` uten det flagget.
- Et barn skal ikke kunne lese eller endre et søskens oppgaver, uker, plikter, penger eller anbud. `supabase/test/03-flere-barn.sql` og `04-oppdrag.sql` sjekker det.
- Et barn skal ikke kunne godkjenne sitt eget anbud eller sette beløpet på et oppdrag.
- Ingen RPC skal kunne kalles av `anon`. Databasetestene sjekker det.
- Et barn skal ikke kunne lese de voksne (SEC-02). Et barn skal ikke kunne se hvor de voksne får varsler, og ingen innlogget bruker skal kunne sende varsler til andre enn seg selv. Fra 1.30.0: en innlogget bruker leser bare `endpoint` og `created_at` for sine egne telefoner, aldri nøklene, og skriver ingenting direkte i `push_subscriptions` eller `push_outbox`. Bare databasen legger varsler i kø, med faste tekster. `push_test` sender bare til kontoen selv. `send-push` tar ingen data fra den som kaller. `17-varsler-pa-telefonen.sql` sjekker det.
- Loggen fra `send-push` skal bare ha antall og statuskoder, aldri tekst, navn, familie eller adresser til telefoner. `scripts/push.test.mjs` sjekker det. Funksjonen sender bare til tjenestene i `PUSH_HOST` i `webpush.js`, og databasen godtar bare de samme.
- Ingen familie skal kunne fylle databasen (SEC-08). Ny tekst i en tabell trenger en øvre lengde i `*_size_check`, og en ny tabell som en forelder kan legge til rader i, trenger en grense i `guard_family_size` eller i funksjonen som skriver.
- Tabeller med e-post eller kontoer skal ikke inn i `supabase_realtime`. Slettinger der filtreres ikke av RLS. `01-tilgang.sql` sjekker det.
- Loggen fra `scripts/remind.mjs` er offentlig i et offentlig repo. Skriv bare antall, aldri navn. Skriv aldri svarteksten fra Supabase, en spørring eller en feilmelding som ikke er `RestError`. Bruk `publicError` (FUGL-03).
- Bare filene i `SITE_FILES` og `icons/` publiseres (FUGL-01). Ikke publiser rotmappen, og ikke legg dokumentasjon, SQL eller ekte data i en fil som publiseres.
- En takk fra forelderen sendes aldri i et varsel. Den står bare i appen.
- CSP-en i `index.html` skal ikke få `'unsafe-inline'`, `'unsafe-eval'` eller `*` (SEC-09). Stil hører hjemme i `css/app.css`, ikke i `style=""`, og hendelser i `data-action`, ikke i `onclick=""`. Trenger appen en ny adresse på nett, legg den i riktig direktiv (`connect-src`, `script-src` eller `frame-src`) og i testen.
- Appen skal ikke kunne vises inne i en annen side (SEC-14). Ikke fjern sjekken rundt `boot()` nederst i `js/app.js`.
- Actions i arbeidsflytene festes til full commit-SHA med versjonen som kommentar (CI-03). Ikke bruk en tag som `@v4`.

## Kjøre og teste

```bash
npm test
npm run test:db
npm start
```

`npm test` er `node --test` og tar med `js/logic.test.js`, `js/storage.test.js`, `js/render.test.js`, `js/live.test.js`, `js/login.test.js`, `js/wardrobe.test.js`, `scripts/rest.test.mjs`, `scripts/remind.test.mjs`, `scripts/sw.test.mjs`, `scripts/push.test.mjs`, `scripts/build-site.test.mjs` og `worker/remind.test.mjs`. Viser du ny fritekst i `render.js`, legg feltet inn i `evilState` i `js/render.test.js`. `npm run test:db` trenger en lokal Postgres (standard `postgres`/`postgres` på localhost, ellers `PGHOST`, `PGUSER`, `PGPASSWORD`). Kjør den når du endrer `supabase/schema.sql`. Åpne http://127.0.0.1:4173/ . På localhost virker `?dato=2026-12-02`. Det virker ikke på GitHub Pages.

Prøvemodus lokalt krever tom `supabaseUrl` og `supabaseAnonKey`. Den publiserte `js/config.js` er fylt ut, så den vanlige serveren viser innlogging. Ikke tøm nøkkelen i en commit for å teste.

## Tilbakemeldinger

Bruk bare serverberegnet rolle. Ingen klient kan lese meldingene. Gi aldri nettleseren `NETIM_SMTP_PASSWORD`. Se [tilgang og sletting](../tilbakemelding.md).
