# KryssAv

**Små oppgaver. Stor mestring.**

Familiens oppgaver og lommepenger samlet på ett sted.

Barn krysser av og sender inn når de er klare. **Ikke sendt inn** betyr at oppgaven fortsatt ligger hos barnet. **Til godkjenning** betyr at foreldrene kan vurdere den. Godkjente beløp betales utenfor appen og registreres under **Penger**.

**Tilbakemelding** finner du under Mer som forelder og «Hva synes du om KryssAv?» under Meg som barn. Bare foreldre kan be om svar. Ved innloggingsproblemer kan du bruke Kontakt oss. Se [oppsett av e-post og lagring](docs/tilbakemelding.md).

På forsiden kan nye familier klikke **Prøv uten konto** for å teste både barne- og foreldrevisningen lokalt, og lese **Slik fungerer KryssAv** for å se hvordan familien fordeler oppgaver, godkjenner og betaler, følger sparemål og tilpasser ukeplanen til ett eller to hjem.

En enkel, mobil arbeidsliste for barna i familien. Fugl var den første. Barna huker av oppgaver på telefonen sin. Mamma og Nils godkjenner, ser hva som er tjent, og kan endre listen fra sin egen telefon.

En familie kan ha flere barn. Hvert barn har sin egen ukeplan, sine egne oppgaver, sin egen bonus og sine egne penger. Noen oppgaver kan være felles. Da tar barnet som gjør den først, oppgaven.

Foreldre får en bekreftelse når de lagrer en endring. Automatisk lagring skjer i bakgrunnen. Hvis lagringen mislykkes, vises en feilmelding.

Når du kommer tilbake til appen, henter den ferske data i bakgrunnen. Uendret innhold blir stående. En ny versjon tas i bruk neste gang siden lastes. Du kan laste siden på nytt selv hvis du vil ha oppdateringen med en gang.

Siden er statisk og ligger på GitHub Pages:

https://kryssav.no/

Før Supabase er koblet på, virker appen i prøvemodus. Da lagres alt bare på den telefonen du bruker.

## Finn det du trenger

| Hvis du vil | Les |
|---|---|
| Komme i gang som familie | [Brukerveiledning](docs/bruk.md) · [Installer på telefonen](docs/bruk.md#installer-kryssav) |
| Forstå oppgaver og penger | [Ukeregler](docs/bruk.md#regler) · [Beregninger og unntak](docs/regler.md) |
| Sette opp en egen installasjon | [Oppsett og drift](docs/oppsett.md#det-du-må-gjøre-selv) · [Supabase](docs/oppsett.md#supabase) · [Innlogging](docs/oppsett.md#google-innlogging) |
| Administrere tjenesten | [Varsler](docs/oppsett.md#varsling-og-påminnelse) · [Sikkerhetskopi](docs/sikkerhetskopi.md) · [Domene og navnehistorikk](docs/navn-og-domene.md) |
| Endre kode | [Kodekart](docs/kodekart.md) · [Arkitektur](docs/arkitektur.md) · [Designprofil](docs/designprofil.md) |

## Utvikling og prosjektstatus

[Status](docs/status.md) · [Kodekart](docs/kodekart.md) · [Plan](docs/prosjektplan.md) · [Ny enhet og publisering](docs/publisering.md)

| Kommando | Resultat |
|---|---|
| `npm run status` | Utgave, forventet skjema, neste forslag og lokal Git-status |
| `npm run status -- --live` | Også GitHub-kjøringer for gjeldende commit |
| `npm run status:write` | Oppdatert statusfil fra endringslogg, skjema, cache og plan |
| `npm run benchmark:mobile` | [Oppstart med 4–260 ukers historikk](docs/ytelse.md) i simulert mobilvisning. Krever samme oppsett som mobiltesten |
| `npm run test:browser` | Mobiltest i installert Chrome etter `npm ci --ignore-scripts`. Tester rollevalg uten ekte innlogging, deretter sjekkliste, innsending, godkjenning og betaling i prøvemodus. Sjekker at antrekk og betaling overlever bytte av service worker og omstart uten nett |
| `npm run check:feedback` | Leser siste SMTP-test og siste fullførte påminnelsesjobb på main fra GitHub. Fanger opp advarsler om manglende e-postoppsett. Ved manglende TCP-forbindelse kan SMTP-testen prøve en ny maskin én gang. Bekreft levering i innboksen. Se [siste bekreftede levering](docs/tilbakemelding.md#bekreftet-levering-22-desember-2026). |
| `npm run verify` | Node-tester og lokalt bygg |
| `npm run release` | Klargjøring inkludert databasetester på isolert testserver. Oppretter og sletter testdatabasene |
| `npm run verify:production` | Nytt bygg og sammenligning av alle filene på kryssav.no |

## Kjøre lokalt

```bash
npm test
python3 -m http.server 4173
```

Åpne http://127.0.0.1:4173/

Etter endringer i appfilene kjører du `npm run assets` før `npm test`. Ta med endringene i `index.html`, `personvern.html` og `sw.js` i samme commit. Versjonen er et tall beregnet fra filene. Gjentatt kjøring med samme innhold gir samme resultat. Dokumentasjon og tester påvirker ikke tallet.

### Databaseoppgraderinger

Ved ny installasjon bruker du [samlet skjema](supabase/schema.sql). For en eksisterende database sjekker du først `select version from public.schema_version where id;`. Sammenlign med [forventet skjema](docs/status.md). Kjør bare manglende [migreringer](supabase/migrations/) i tidsrekkefølge fra riktig startversjon. Kjeden er 1.55.0 → 1.59.0 → 1.62.0 → 1.65.0. Hvis versjonen allerede stemmer, er du ferdig.

Ved neste skjemaendring oppdaterer du både det samlede skjemaet og en ny fil med tidsstempel i `supabase/migrations/`. Sjekk startversjonen under lås, kjør endringen i én transaksjon og sett ny versjon til slutt. Verifiser `public.schema_version`, tilgang og bevarte data. GitHub Pages kjører aldri migreringer i produksjon. Eldre migreringer fra før 1.55 er ikke med i mappen.

`npm run test:db` skal bare kjøres på en testserver. Den oppretter og sletter egne testdatabaser. Den tester også oppgraderingen med eksisterende oppgaver og utbetalinger. Testene i JavaScript og SQL deler [eksempler på betalerrotasjon](supabase/test/fixtures/betalere.csv).

### Ytelse og tester

Ved oppstart hentes dagens pliktkryss og påminnelser. Visningen `week_tasks` bruker den innloggedes tilgang i PostgreSQL 15 eller nyere og utelater tunge detaljer for avsluttede oppgaver i tidligere uker. Appen kan hente originalradene hvis visningen mangler. JSON-eksport krever full historikk.

Kjør `npm run benchmark` med 4, 52, 156 og 260 uker syntetisk historikk. Volumtallene gjelder ukomprimert JSON. Sammenlign på samme maskin med samme Node-versjon. Se [tidligere målinger](https://github.com/nilsrle/kryssav/blob/f5bceb8cb76f4fa07e864c826beefbee64c08dba/docs/teknisk-plan.md).

`npm test` kontrollerer lokale Markdown-lenker og overskriftsankre. Testene dekker også reglene, lagringen, påminnelsens adresse og feilmeldinger, at tekst fra databasen aldri blir HTML på skjermen, at bygget til GitHub Pages bare har appens filer, og at sikkerhetsreglene i siden (CSP) passer appen.

Databasetestene kjører `supabase/schema.sql` i en tom Postgres og sjekker hvem som kan lese, skrive og kalle funksjonene, at søsken ikke ser hverandres data, at to familier ikke ser eller rører hverandres data, hvordan felles oppgaver tas, og hva som skjer ved ukeslutt. De oppgraderer også en database fra 1.0.12 og sjekker at alt blir Fugls og familien Mamma og Nils. De trenger en lokal Postgres der brukeren `postgres` har passordet `postgres`, eller `PGHOST`, `PGUSER` og `PGPASSWORD` satt til noe annet:

```bash
npm run test:db
```

Enhetstester, databasetester og mobiltesten kjører i GitHub Actions ved hver push til `main` og i pull requests (`.github/workflows/test.yml`). Publiseringen stopper hvis `npm test` eller databasetestene feiler. Alle handlingene i arbeidsflytene er låst til en bestemt commit, med versjonen som kommentar. Dependabot foreslår nye versjoner hver mandag i én pull request (`.github/dependabot.yml`), og testene sjekker at ingen handling bruker en tag som `@v4`.

På localhost kan du legge `?dato=2027-01-06` etter adressen for å se appen som om det var den dagen. Det virker ikke på GitHub Pages.

## Videre endringer

Start med [AGENTS.md](AGENTS.md), [kodekartet](docs/kodekart.md) og [åpne oppgaver](docs/prosjektplan.md). Se [arkitektur](docs/arkitektur.md) for skjema og lagring. Oppdater README, [regler](docs/regler.md) og [endringslogg](CHANGELOG.md) når oppførselen endres.
