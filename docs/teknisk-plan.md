# KryssAv · Teknisk plan 1.54–1.60

**Start her på en ny enhet.** Hent siste `main` i `nilsrle/kryssav`. Les `AGENTS.md` og dette dokumentet. Kontroller [endringsloggen](../CHANGELOG.md) før du velger første åpne punkt.

**Status 16. desember 2026.** [1.59.0](https://github.com/nilsrle/kryssav/commit/5aa1e49301bc9a89f34a43041be2fabe2dd37ee3) er publisert med Supabase 1.59.0. Alle 30 filer ble verifisert. Utgivelsen 1.60 bruker samme database.

**Foreslått neste oppgave**
> Fortsett KryssAv fra `docs/teknisk-plan.md` i `nilsrle/kryssav`. Kontroller status for 1.60 før videre arbeid. Vent med publisering til jeg ber om det.

Versjonsnumrene er forslag. Den tekniske planen foreslår å utsette videre arbeid med fuglen etter [personlighetene i 1.53](fuglegarderoben.md). De tidligere ideene om personlige bakgrunner, to reisemål som pilot, postkort og sesongkalender kan tas opp igjen med nye versjonsnumre. Oppdater status, målinger og lenke til commit etter hvert trinn.

## 1.54 · Første arbeidsøkt

- [x] Laget `npm run benchmark` med syntetiske data, separat fra regresjonstestene.
- [x] **PERF-06.** [Service workeren](../sw.js) leverer det ferske svaret mens en kopi lagres i bakgrunnen. I testen med 3,4 sekunders skrivetid kom fersk konfigurasjon etter 7 ms. Før kom gammel kopi etter 3 011 ms. [Testene](../scripts/sw.test.mjs) dekker også skrivefeil og sen oppdatering etter tidsavbrudd.
- [x] **PERF-07.** [Barnets sider](../js/render.js) deler indeks, ukerekke og fuglens fremgang innenfor hver visning, også ved feiring.
- [x] **PERF-08.** [Historikken](../js/logic.js) teller alle relevante uker og beregner detaljer for de siste åtte. Listen kan fortsatt åpnes direkte uten en ekstra oppdatering. Lommebok, rekorder og plagg bruker hele historikken.
- [x] 328 tester besto og nettstedet bygget. Kontrollert i Chromium med versjonsbytte fra v83 til v84, oppstart uten nett, historikk og garderobe. Ingen endring i databasen eller opptjeningsreglene.

### Lokal sammenligning av 1.53 og 1.54

Tid i ms for å lage HTML, før → etter. Fem serier per versjon kjørt annenhver gang på samme maskin med Node.js 24.22.3. Tabellen viser medianen av fem medianer, hver med 15 målinger etter fire oppvarminger. Samme datagrunnlag som nedenfor. Nettverk, database og tegning i nettleseren er utelatt.

| Avsluttede uker | Oppgaver | Meg | Meg med feiring |
|---:|---:|---:|---:|
| 4 | 0,138 → 0,111 | 0,224 → 0,150 | 0,265 → 0,210 |
| 52 | 0,396 → 0,460 | 1,016 → 0,542 | 1,350 → 0,482 |
| 156 | 0,491 → 0,425 | 1,884 → 0,937 | 2,498 → 1,204 |
| 260 | 0,810 → 0,713 | 3,503 → 1,504 | 3,963 → 2,014 |

«Meg» tok 57 % kortere tid med 260 uker. «Oppgaver» viste ingen entydig endring. Mål responstid på mobil separat i 1.55.

## 1.55 · Avkryssing (PERF-01)

- [x] Vanlige kryss og sjekklistepunkter bruker én forespørsel mot tidligere seks. Databasen sender hele den endrede raden. `applySaved` kan dermed bruke svaret direkte. Sanntid kommer i tillegg.
- [x] Testet angre, delte oppgaver, tilgang for søsken, ukeskifte og eldre database. To samtidige PostgreSQL-økter krysset av ulike punkter på samme oppgave og begge ble lagret.
- [x] 330 apptester og databasetestene besto lokalt. Bygg kontrollert.
- [x] Supabase 1.55.0 er installert. Begge funksjonene og tilgangene er kontrollert.

I Chromium med mobilvisning og simulert svartid på 80 ms per HTTP-kall gikk medianen for vanlige kryss fra 177 til 90 ms og for sjekklistepunkter fra 175 til 85 ms. Fem målinger etter én oppvarming per handling. Testen målte kallene i `childDo` med en lokal testserver, uten reell databasetid, sanntid eller tegning av skjermen. Mål i produksjon separat.

## 1.56 · Oppstart (PERF-03)

- [x] Hent appinnstillinger og medlemskap parallelt. Vent med familiedata til medlemskapet er kontrollert og med barnets oppgaver til uken er oppdatert.
- [x] Hent familienavn, skjemastatus og foreldrenes kontoliste parallelt med familiedata. Behold varsler og tilgangsstatus ved første visning for å unngå ny tegning.
- [x] 332 tester besto. Chromium-testen dekket også invitasjon, manglende medlemskap, avvist innlogging, utlogging og kontobytte under oppstart.

Tid fra navigasjon til hovedmenyen var i dokumentet med testdata i Chromium (375 × 812, 80 ms simulert forsinkelse per Supabase-kall, uten service worker). Median av fem starter etter én oppvarming. Dette er lokale målinger med variasjon mellom kjøringene. Faktisk mobilnett og tid til første trykk er ikke målt.

| Konto | 1.55 | 1.56 |
|---|---:|---:|
| Barn, én familie | 649 ms | 583 ms |
| Forelder, én familie | 781 ms | 478 ms |
| Barn, flere familier | 820 ms | 758 ms |
| Forelder, flere familier | 853 ms | 635 ms |

## 1.57 · Kopiering og tegning (PERF-04 og PERF-05)

- [x] Fjernet overflødige kopier ved avkryssing, oppgaveredigering og innlasting. Beholdt kopi til bruk ved feil.
- [x] Sammenlign data før konvertering av uendret historikk. Hopp over ny tegning når sanntid bekrefter barnets lagrede kryss.
- [x] Oppdater endrede oppgavekort, beløp og fremgang. Kontrollert mot full tegning i Chromium. Tastaturfokus på en urørt rad, rulleposisjonen og åpen «Ferdig» ble bevart.
- [x] 335 tester og bygg besto. Testet sjekkliste, avkryssing, angre og avvist lagring med simulert Supabase i Chromium.

Tid for å lage lagringsplan ved uendrede data i `npm run benchmark`. Median av tre serier per versjon kjørt annenhver gang på samme maskin. Tallene omfatter ikke selve lagringen i Supabase.

| Uker | 1.56 | 1.57 |
|---:|---:|---:|
| 4 | 0,220 ms | 0,082 ms |
| 52 | 2,004 ms | 0,596 ms |
| 156 | 5,763 ms | 1,517 ms |
| 260 | 10,562 ms | 3,667 ms |

I én lokal Chromium-serie med syv oppgaver tok oppdatering av HTML og layout omtrent 5,1 ms før og 4,1 ms etter (30 vekslinger etter seks oppvarminger). Dette er en indikasjon, og omfatter ikke nettverk eller maling av skjermen.

## 1.58 · Forenkling av appkoden

- [x] Samlet utkast, favoritter og lagringsdata i `js/wardrobe.js`. Mål og innstillinger har egne funksjoner.
- [x] Flyttet lagring av innloggingssteg og rydding ved utlogging til `js/login.js`. Samlet CSS for innlogging og invitasjoner.
- [x] Samlet kø og abonnement i `js/live.js`. Én liste i `js/storage.js` angir hvilke familietabeller appen følger. Delvis innlasting krever samme familie.
- [x] 344 tester besto. Bygget inneholder 30 filer. Chromium med simulert Supabase dekket kodesteg, omstart, innloggingsfeil, invitasjoner, kontobytte, familievalg og et åpent utkast med innkommende endringer.
- [x] Testet oppgradering fra v87 til v89 og oppstart uten nett med historikk, plaggmål, navn, demping, antrekk og favoritt. Ingen databaseendring.

## 1.59 · Mindre historikk ved oppstart

- [x] Målte ukomprimert JSON med `npm run benchmark`. For ett barn med tre daglige plikter og ukentlig påminnelse over 260 uker faller anslaget fra 1 882 til 1 264 KiB. Dagens tre kryss og én påminnelse erstatter 5 463 kryss og 261 påminnelser ved oppstart. Dette måler datamengde, ikke responstid.
- [x] Avgrenset oppstart og sanntid til dagens pliktkryss og påminnelser. Beholdt full JSON-eksport med kontroll før sletting. Dagsfilteret alene krever ingen databaseendring.
- [x] Testet med to barn, pause, over 2 000 rader per logg, datoskifte og delvis lesing. Chromium med simulert Supabase hentet alle 1 203 kryss i eksporten og stoppet sletting ved manglende data. Testet også oppgradering v89 → v90 og oppstart uten nett i prøvemodus.
- [x] PERF-02. Grupperte oppgaver per uke i `week_tasks`. Klienten bruker fortsatt én oppføring per oppgave for å bevare beregningene. Detaljer for avsluttede, godkjente og ikke utførte oppgaver hentes ved full eksport. Skjema 1.59.0 krever PostgreSQL 15 eller nyere.
- [x] Sammenlignet over 1 000 uker med originalene, inkludert ventende oppgave, oppdrag, pause, tapte uker, bonus, penger, rekorder, plagg og enkeltoppdatering. Alle 349 JavaScript-tester og databasetestene på lokal PostgreSQL 17 besto. Testet tilgang for barn og migrering fra gammelt skjema.
- [x] I femårseksempelet falt oppgavedelen fra 1 108 til 499 KiB. Samlet anslag etter begge tiltakene er 654 KiB, ca. 65 % mindre enn ved start. Målingen i `scripts/benchmark.mjs` bruker en syntetisk kopi av radformatet. Faktisk lastetid og kostnad i produksjon er ikke målt.
- [x] Supabase 1.59.0 er installert på PostgreSQL 17.12. Verifisert lesetilgang, sperre for anonyme, tilgangsregler og samsvar i antall oppgaver.

## 1.60 · Versjonering og oppgraderinger

- [x] Generer cacheversjon, importkart, forhåndslasting og CSP-hash med `npm run assets`. Kontroller resultatet i GitHub Actions via `npm test`.
- [x] Testet oppgradering fra 1.59 i Chromium og omstart uten nett med historikk og fuglegarderobe.
- [x] Versjonert migrering for 1.55 → 1.59 ved siden av samlet skjema. Testet også lokalt fra Git-versjon 0f295b9 med syntetiske data. Ny kjøring ble avvist av versjonskontrollen.
- [x] Ni delte tilfeller for valg av betaler i JavaScript og PostgreSQL. 360 tester besto i Node, og databasetestene besto på PostgreSQL 17.
- Ved publisering kontrolleres begge GitHub-kjøringene og filene på kryssav.no. Ingen ny migrering i produksjon.

## Målinger fra 1.53

Node.js 24.22.3, ett barn, syv oppgaver per uke, én betalt utbetaling per avsluttet uke og en aktiv uke. Median av 15 kjøringer etter fire oppvarminger i siste serie. Bruk samme maskin ved sammenligning. Tidene omfatter lokal kode, uten nettverk, database og nettleserens tegning av skjermen.

| Operasjon | 4 uker | 52 uker | 260 uker |
|---|---:|---:|---:|
| Oppgaveforekomster | 35 | 371 | 1 827 |
| JSON for forekomster, ukomprimert | 20 KiB | 218 KiB | 1 076 KiB |
| `structuredClone` | 0,097 ms | 1,053 ms | 4,900 ms |
| `materialize` | 0,026 ms | 0,147 ms | 1,159 ms |
| `planCloudSave` uten endringer | 0,144 ms | 1,753 ms | 8,369 ms |
| HTML for Oppgaver | 0,081 ms | 0,190 ms | 0,571 ms |
| HTML for Meg | 0,163 ms | 0,766 ms | 3,447 ms |

**Reproduksjon.** Bruk `blankState` og `materialize` med 2026-12-16. Legg til avsluttede uker med låste krav, godkjente kopier av de syv oppgavene og én betalt utbetaling per uke. Kjør `materialize` igjen. Mål funksjonene separat med `performance.now()`. Bruk `tablesFromState(state).instances` til størrelsesmålingen og `renderApp` med barnerolle til HTML.

**Kontrollert test av PERF-06.** Simulert forespørsel til `js/config.js?v=83` med umiddelbart nettverkssvar, gammel hurtigbuffer og 3,4 sekunders forsinket skriving ga gammel kopi etter 3 011 ms. Hyppigheten i produksjon er ukjent.

**Omfang.** 17 515 linjer egen appkode fordelt på 12 990 i klienten, 3 848 i SQL og 677 i backend og varslinger. Med 12 397 testlinjer og 224 linjer utviklingsverktøy blir det 30 136 linjer. Kommentarer og tomlinjer er inkludert. Tredjepartsbiblioteker er utelatt.

Funn-ID-ene PERF-01 til PERF-08 gjelder denne gjennomgangen av 1.53. Eldre gjennomganger bruker noen av de samme numrene om andre funn. Bruk filnavnet og versjonen som referanse.
