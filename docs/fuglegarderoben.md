# P-25 · Fuglegarderoben

1.48 er publisert. Utprøving med barn gjenstår. 1.49 og 1.50 er forslag til senere arbeid.

## Mål
Barnet skal kunne prøve et plagg, se hvordan det passer sammen med resten, og lagre en egen stil uten hjelp. Garderoben skal være frivillig. Oppgaver, utbetalinger og sparemål skal fortsatt være lette å finne.

## 1.48 · Prøv og kombiner

- [x] Fjern myntreiret fra barnets lommebok. Behold «Du skal få», beløp som venter på godkjenning, bonus og det nøyaktige totalbeløpet under «Se mer». Sjekk at totalbeløpet også vises når flere summer er like.
- [x] Legg knappen «Kle på fuglen» i «Meg → Fuglen min». Behold navn og demping under «Innstillinger for fuglen». Ingen ny fane.
- [x] Åpne en egen mobilvisning med stor fugl øverst. Vis «Hode», «Hals», «Hale» og «Pynt» med symbol og tekst. Vis bare én kategori om gangen. La barnet velge «Ingen» i hver kategori.
- [x] Vis resultatet med én gang. Et trykk på et låst plagg viser hvordan det ser ut og hva som gjenstår. Merk det «Prøver». Gi barnet «Ta av» og forklar hvorfor «Bruk antrekket» er utilgjengelig mens et låst plagg er på.
- [x] «Bruk antrekket» lagrer hele kombinasjonen én gang. «Avbryt» gjenoppretter forrige utseende. Ved feil beholdes utkastet for samme barn med knappen «Prøv igjen». Forkast utkastet ved utlogging eller familiebytte.
- [x] Behold «Bruk alltid nyeste antrekk». Barn som har valgt selv, får se nye plagg i feiringen uten at det lagrede antrekket endres.
- [x] Vis ett kommende plagg med konkret fremdrift, for eksempel «2 av 3 hele uker · Snart får du lue». Etter siste plagg vises hele samlingen.

### Første samling

| Kategori | Tilgjengelig fra start | Låses opp med hele uker totalt |
|---|---|---|
| Hode | Caps | Lue etter 3 og krone etter 10 |
| Hals | Halstørkle | Skjerf etter 6 |
| Hale | Uten pynt | Sløyfe etter 1 |
| Pynt | Uten pynt | Stjerner etter 15 |

Caps og halstørkle er nye startplagg. De gir barnet et valg første dag. En fugl uten pynt skal alltid være mulig. Alle tidligere godkjente uker teller. En pause eller brutt rekke fjerner ingen plagg.

### Overgang fra 1.47

I 1.47 legger `birdMarkup` i `js/bird.js` alle tidligere plagg oppå hverandre. «Skjerf» viser også sløyfe og lue. «Krone» viser både lue og krone. Behold dagens utseende til barnet aktivt lagrer et nytt antrekk.

- [x] Behold `bird_outfit` for automatisk og tidligere fast valg. Legg til et valgfritt felt for en egen kombinasjon per barneprofil. Uten kombinasjon brukes dagens tegning. Ved første redigering vises det gamle utseendet til barnet velger et plagg. Ved bytte av hodeplagg erstattes både gammel lue og krone. Behold øvrige lag. Tilby «Bruk alltid nyeste antrekk» for å gå tilbake.
- [x] Bruk en felles oversikt over plagg, plassering og krav i klienten. La Supabase kontrollere barnets tilgang, gyldige kombinasjoner og opptjening ved lagring. Håndter eldre klienter uten at en navneendring sletter et nytt antrekk. Foreldrenes forhåndsvisning skal være skrivebeskyttet.
- [x] Oppdater prøvemodus, eksport, personverntekst og synkronisering. Bruk samme antrekk i Oppgaver, Ekstra, Meg og vanlige feiringer. Legg ut bakoverkompatibel databaseendring før klienten.

## 1.49 · Nye plagg gjennom innsats

Vurder etter utprøving av 1.48. Velg få, tydelige mål som kan beregnes fra pålitelig historikk.

| Forslag | Krav |
|---|---|
| Solbriller | 25 godkjente oppgaver |
| Hodetelefoner | 50 godkjente oppgaver |
| Kappe | 100 godkjente oppgaver |
| Detektivhatt | Første godkjente og utførte egenoppgave |

- [ ] Avklar hvilke historiske data som faktisk finnes før tersklene låses. Tell hver godkjente forekomst én gang, også ved flere betalinger. Utelat sjekklistepunkter, overtatte oppgaver hos den som ga dem fra seg og rene prisforslag.
- [ ] Godskriv tidligere innsats uten en serie feiringer ved oppgradering. Vis ett samlet varsel i appen ved nye opplåsinger. Ingen kjøp, poeng, tidsfrister, sammenligning mellom søsken eller krav om daglig bruk.
- [ ] Test om barna ønsker flere kategorier før «Briller» og «Kropp» legges til. Vis alltid hvilke plagg som erstatter hverandre.

## 1.50 · Valgfri utvidelse

Vurder lagrede favorittantrekk og sesongplagg hvis barna faktisk bytter stil over tid. Sesongplagg skal kunne beholdes og skaffes senere. Utsett nye belønningssystemer til det er klart at barna forstår garderoben.

## Før publisering

- [ ] Be yngre barn og tenåringer prøve tre ting uten forklaring. Kombiner to plagg, finn ut når et låst plagg blir tilgjengelig, og gå tilbake til forrige stil. Sjekk at de fortsatt finner oppgaver og penger.
- [ ] Test 0, 1, 3, 6, 10 og 15 hele uker, automatisk antrekk, alle gamle valg, første redigering, avbrudd og ny opplåsing. Kontroller at endring av én kategori lar resten være uendret.
- [ ] Test 320 px bredde, nettbrett, tastatur, skjermleser, redusert bevegelse og tydelig valgt tilstand uten å bruke farge alene. Bruk trykkflater på minst 44 × 44 px.
- [ ] Test nettfeil, ny innlogging, to enheter, søsken og samme konto i to familier. Avvis ugyldige og låste plagg også ved direkte lagringsforsøk.
- [ ] Kjør `npm test`, `npm run test:db` og `node scripts/build-site.mjs`. Oppdater hjelpetekster og endringslogg før levering.
