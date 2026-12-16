# KryssAv – start her

KryssAv er en mobil PWA for familiens oppgaver og lommepenger.
GitHub Pages publiserer statiske filer fra `nilsrle/kryssav`. Supabase håndterer familiedata.

## Start en økt

1. Kjør `npm run status`. Sjekk lokale endringer før du henter eller bytter kode.
2. Se [prosjektstatus](docs/status.md) og [prioritert plan](docs/prosjektplan.md).
   Brukerens bestilling går foran forslagene i planen.
3. Finn funksjonen og testen i [kodekartet](docs/kodekart.md).
4. Les de relevante delene av oppslagsfilene nedenfor. Reglene der gjelder fortsatt.
   Bruk funksjonsnavn og overskrifter til å avgrense søk.
5. Kjør målrettede tester underveis. Vis korte resultater og konkrete avvik.
   Unngå å hente hele testlogger og historiske dokumenter når utdrag holder.

## Oppslagsfiler

- [Uker, plikter, oppdrag, betalere og varsler](docs/oppslag/regler.md)
- [Familievalg, roller, koder, personvern og sletting](docs/oppslag/familie.md)
- [Barnets skjerm og fuglen](docs/oppslag/barn.md)
- [Foreldrenes skjerm](docs/oppslag/foreldre.md)
- [Detaljert filkart, dataflyt og synkronisering](docs/oppslag/teknikk.md)
- [Sikkerhet, tilgang og testkrav](docs/oppslag/sikkerhet.md)
- [Publisering og verifisering](docs/publisering.md)

## Brukeropplevelse

- Skriv kort og hverdagslig på norsk bokmål. Følg [designprofilen](docs/designprofil.md).
- Maskoten heter fuglen. Bruk barnets navn og familiens lagrede navn i grensesnittet.
- I eksempelfamilien heter de voksne Mamma og Nils. Nils er stefar.
- Bevar installasjon, tilgjengelighet, åpne utkast og fokus ved synkronisering.
- Ingen tvungen sidelasting ved oppdatering. Behold historiske lagringsnøkler og eksportformat.
- Bruk syntetiske testfamilier. Lokalt kan dato settes med `?dato=2026-12-02`.
- Prøvemodus bruker lokal lagring. Ikke sjekk inn tom eller privat konfigurasjon.

## Regler som alltid gjelder

- Se [forretningsreglene](docs/regler.md) før endring av beregninger.
- Bare godkjente oppgaver gir penger. Bonus gis høyst én gang per periode.
  Historiske beløp og betalere skal ikke endres ved katalogendringer.
- Hverdagsplikter gjelder én dag og gir ingen penger. Bruk Oslo-datoen.
- Pause og tomme uker bryter ikke rekker. Rekorder og plagg påvirker ikke penger.
- Behold samsvar mellom JS og SQL for ukeskifte, godkjenning, rotasjon og betaling.
- Familiedata må holdes adskilt også under kontobytte og forsinkede svar.
- Hent full historikk før JSON-eksport og sletting. Avbryt sletting ved lesefeil.

## Sikkerhet

- Les sikkerhetsoppslaget før endringer i innlogging, database, varsler eller utrulling.
- Ingen hemmelige nøkler i klient, Git, logger eller testdata. Bruk bare offentlig konfigurasjon.
- Behold RLS og rollegrenser. Barn skal aldri se søskens data eller godkjenne egne oppgaver.
- Bruk eksisterende RPC-er for barnehandlinger, godkjenning, tilbakesending og sletting.
  Ingen RPC-tilgang for anonym rolle. Invitasjoner krever aktiv aksept.
- Beskytt brukerdata mot HTML-injeksjon. Utvid `evilState` ved nye fritekstfelt.
- Behold CSP, sperren mot innramming og begrenset sanntidspublisering.
- Fest GitHub Actions til full commit-SHA med versjonskommentar.
- Bare filer i byggeskriptets tillatte liste skal publiseres.

## Avslutt en endring

1. Oppdater README og CHANGELOG. Oppdater relevante oppslag og arkitektur ved endret flyt.
   Ved regelendringer oppdateres også `docs/regler.md` og tester.
2. Legg nye klientmoduler i `SITE_FILES`. Kjør `npm run assets` ved endring av appfiler.
3. Ved skjemaendring oppdateres samlet SQL, migrering, `DB_VERSION` og databasetester.
4. Oppdater planen. Kjør `npm run status:write` og `npm run verify` for tester og bygg.
5. Ved utgivelse kjør `npm run release` med lokal testdatabase. Den oppdaterer status,
   kjører begge testsuitene og bygger siden. Den gjør ingen push.
6. Publiser når brukeren har bedt om det. Push til main utløser produksjonssetting.
   Stopp ved vesentlige avvik. Følg begge GitHub-kjøringene til de er ferdige.
7. Oppgi resultat, vesentlige avvik og gjenstående arbeid i en kort rapport.
