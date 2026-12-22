# Arbeid på en ny enhet

Åpne `nilsrle/kryssav` i en ny Codex-samtale. Bruk denne teksten når du vil fortsette.

> Fortsett med KryssAv. Les AGENTS.md og kjør npm run status. Kontroller siste main og lokale endringer. Bruk docs/prosjektplan.md og docs/kodekart.md for å finne neste oppgave og relevante tester. Vent med publisering til jeg ber om det.

Klon ved behov med `gh repo clone nilsrle/kryssav`. Bruk Node 22 eller nyere, Git og curl. GitHub CLI med lesetilgang trengs for direktestatus. Ingen npm-pakker må installeres.

På Windows kan du bruke `git clone -c core.autocrlf=false https://github.com/nilsrle/kryssav.git` ved ny kloning. Behold LF i kildefilene. CRLF endrer innholdet som brukes til å beregne hurtigbufferversjon og CSP-hash, og kan gi feil i testen av arbeidsflyten for påminnelser.

1. Kjør `npm run status`, deretter `git fetch origin main`. Sammenlign med `git status -sb`.
2. På ren main kan du hente endringer med `git pull --ff-only origin main`. Bevar lokale endringer og undersøk avvik før du fortsetter.
3. Sjekk `npm run status -- --live` for begge GitHub-kjøringene på samme commit. Les bare relevant oppslag.
4. Ved bytte av enhet underveis må uferdig kode være tilgjengelig på en avtalt arbeidsgren. Bare innsendte endringer følger Git. Ikke skyv til main for å mellomlagre.

## Før publisering

- Oppdater endringsloggen med øverste overskrift i formatet `## 1.61.0 – 2026-12-16`. Oppdater [planen](prosjektplan.md). Første åpne punkt er neste forslag.
- Kjør `npm run assets` ved appendringer og `npm run status:write` for å oppdatere [status](status.md). `npm run verify` tester og bygger lokalt.
- Kjør `npm run release` for samlet klargjøring. Den genererer filer, tester, bygger og kjører databasetestene. Den gjør ingen commit, push eller migrering av produksjon.
- Bruk kun en isolert PostgreSQL-testserver. `scripts/test-db.sh` sletter og oppretter databasene `fugl_test` og `fugl_migrering`. Kontroller PGHOST, PGPORT og PGUSER på forhånd. Standard er localhost og port 5432.
- Les `git diff --check`, `git status -sb` og relevante endringer. Kontroller nye filer før du tar dem med. Ved testfeil eller vesentlig avvik stopper publiseringen.

## Ved publisering

Når publisering er bestilt, kontroller eventuelle nødvendige migreringer og skyv den testede commiten til main. Følg begge kjøringene med `npm run status -- --live`. GitHub Pages tester på nytt før utrulling. Jobben `verify` sammenligner filene etter utrulling.

Kjør også `npm run verify:production` fra den rene, publiserte commiten for en uavhengig kontroll. Kommandoen bygger `_site` på nytt og sammenligner forsiden og alle bygde filer byte for byte. Bare avvik prøves på nytt. Ved vedvarende feil må filnavn og GitHub-jobb undersøkes. Feil etter utrulling gir ingen automatisk tilbakeføring.

Når bare verktøy eller dokumentasjon endres, kan nettstedet være identisk med forrige utgave. Kontroller da også at GitHub Pages fullførte for riktig commit.

## Domene, cache og database

Push til `main` kjører `.github/workflows/pages.yml`, som bygger `_site` med `scripts/build-site.mjs` og laster den opp. En ny fil som appen laster, må inn i `SITE_FILES`, ellers mangler den på nettstedet. Siden er https://kryssav.no/ (fra 1.24.2). Domenet står i Settings → Pages → Custom domain, ikke i en `CNAME`-fil, fordi publiseringen går gjennom GitHub Actions. DNS ligger i Cloudflare med «DNS only». Slå ikke på proxyen uten å lese «Ny adresse» i README. Legges svarhoder i Cloudflare, skal CSP-en med hashen av importkartet bli i `index.html`, fordi hashen endres i hver versjon. Sier publiseringen «No artifacts named "github-pages"», har GitHubs liste over artifacts ikke rukket å vise opplastingen ennå. Kjør da bare den feilede jobben på nytt med «Re-run failed jobs». Ikke legg tilbake et Jekyll-oppdrag. Det publiserte etter den statiske siden og lot telefonen bli stående på gammel JavaScript. Det oppdaterer bare frontend. Fra 1.60 brukes `npm run assets` etter endringer i appfiler. Legg nye moduler i `SITE_FILES` først. Ta med genererte endringer i begge HTML-sidene og `sw.js`. Behold versjonerte filnavn i `fonts/` og `vendor/`. Kjør `npm test` og bygg siden.

Ved databaseendringer oppdateres `supabase/schema.sql`, en ny tidsstemplet fil i `supabase/migrations/` og `DB_VERSION` i `js/storage.js`. Test oppgradering og ny installasjon med `npm run test:db`. Kjør bare manglende migreringer for riktig startversjon før publisering. Se README. Del regeltilfeller mellom JavaScript og SQL slik som i `supabase/test/fixtures/betalere.csv`.
