# P-25 · Fuglegarderoben

1.48 til 1.53 er publisert. Utprøving med barn gjenstår.

## 1.63 · Meg og midlertidig prøving

- Ukerekke og rekord er synlige før barnet åpner forklaringen. Ett plaggmål vises på Meg, med valg i garderoben.
- Låste plagg vises midlertidig. Bytter barnet kategori eller går tilbake til antrekket, vises det forrige plagget. Ved lagring brukes antrekket uten det låste plagget. Ugyldige lagringsforsøk avvises fortsatt.
- «Flere valg» samler favoritt, automatisk stil, juleantrekk i desember og navn og personlighet. Plaggmål og navn lagres uavhengig av antrekket.
- Testet lokalt med fiktive profiler i mobilbredde på 320 og 390 piksler. Prøvde låste hodetelefoner over en lue, valgte halstørkle, lagret favoritt og kontrollerte valgene etter omlasting. Den andre profilen fikk sin egen ukerekke og sitt eget plagg.
- Kontrollerte også 3 av 7 med delvis innsending og en uke på 200 kr fra innsending til lokal registrering av betaling. Et avtalt forslag på 50 kr for neste uke endret ikke utbetalingen.
- Ingen ekte Vipps-betaling, skysynkronisering på to enheter eller utprøving med barn i denne runden. Tidligere punkter nedenfor er historikk.

## Mål
Barnet skal kunne prøve et plagg, se hvordan det passer sammen med resten, og lagre en egen stil uten hjelp. Garderoben skal være frivillig. Oppgaver, utbetalinger og sparemål skal fortsatt være lette å finne.

## 1.48 · Prøv og kombiner

- [x] Fjern myntreiret fra barnets lommebok. Behold «Du skal få», beløp som venter på godkjenning, bonus og det nøyaktige totalbeløpet under «Se mer». Sjekk at totalbeløpet også vises når flere summer er like.
- [x] Legg knappen «Kle på fuglen» i «Meg → Fuglen min». Behold navn og demping under «Innstillinger for fuglen». Ingen ny fane.
- [x] Åpne en egen mobilvisning med stor fugl øverst. Vis «Hode», «Hals», «Hale» og «Pynt» med symbol og tekst. Vis bare én kategori om gangen. La barnet velge «Ingen» i hver kategori.
- [x] Vis resultatet med én gang. Et trykk på et låst plagg viser hvordan det ser ut og hva som gjenstår. Merk det «Prøver». Gi barnet «Ta av» og forklar hvorfor «Bruk antrekket» er utilgjengelig mens et låst plagg er på.
- [x] «Bruk antrekket» lagrer hele kombinasjonen én gang. «Avbryt» gjenoppretter forrige utseende. Ved feil beholdes utkastet for samme barn med knappen «Prøv igjen». Forkast utkastet ved utlogging eller familiebytte.
- [x] Behold «Bruk ukeantrekk automatisk». Barn som har valgt selv, får se nye plagg i feiringen uten at det lagrede antrekket endres.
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

- [x] Behold `bird_outfit` for automatisk og tidligere fast valg. Legg til et valgfritt felt for en egen kombinasjon per barneprofil. Uten kombinasjon brukes dagens tegning. Ved første redigering vises det gamle utseendet til barnet velger et plagg. Ved bytte av hodeplagg erstattes både gammel lue og krone. Behold øvrige lag. Tilby «Bruk ukeantrekk automatisk» for å gå tilbake.
- [x] Bruk en felles oversikt over plagg, plassering og krav i klienten. La Supabase kontrollere barnets tilgang, gyldige kombinasjoner og opptjening ved lagring. Håndter eldre klienter uten at en navneendring sletter et nytt antrekk. Foreldrenes forhåndsvisning skal være skrivebeskyttet.
- [x] Oppdater prøvemodus, eksport, personverntekst og synkronisering. Bruk samme antrekk i Oppgaver, Ekstra, Meg og vanlige feiringer. Legg ut bakoverkompatibel databaseendring før klienten.

## 1.49 · Nye plagg gjennom innsats

Fremgang beregnes fra godkjente oppgaver i historikken. De fire kategoriene beholdes inntil barn har prøvd dem.

| Plagg | Krav |
|---|---|
| Solbriller | 25 godkjente oppgaver |
| Hodetelefoner | 50 godkjente oppgaver |
| Kappe | 100 godkjente oppgaver |
| Detektivhatt | Første godkjente og utførte egenoppgave |

- [x] Bruk godkjente oppgaveforekomster i historikken. Tell hver godkjente forekomst én gang, også ved flere betalinger. Utelat sjekklistepunkter, overtatte oppgaver hos den som ga dem fra seg og rene prisforslag.
- [x] Godskriv tidligere innsats uten en serie feiringer ved oppgradering. Vis ett samlet varsel i appen ved nye opplåsinger. Ingen kjøp, poeng, tidsfrister, sammenligning mellom søsken eller krav om daglig bruk.
- [ ] Test om barna ønsker flere kategorier før «Briller» og «Kropp» legges til. Vis alltid hvilke plagg som erstatter hverandre.

## 1.50 · Favoritt og juleantrekk

- [x] Lagre én favoritt per barn. La barnet prøve, bytte og fjerne favoritten. Avbryt uten å endre profilen.
- [x] Vis juleantrekk som snarvei i desember. Behold nisselue, juleskjerf og snøfnugg som frie valg hele året.
- [ ] Prøv med barn før flere favoritter eller nye belønningssystemer vurderes.

## 1.51 · Plaggtriks på Meg

- [x] Bruk det aktuelle antrekket. La hvert plagg få tur, og la fuglen hilse når den ikke har plagg.
- [x] Støtt trykk, Enter og mellomrom. Ved redusert bevegelse skal barnet få en kort tekst uten animasjon.
- [x] Behold vanlige reaksjoner på Oppgaver og la garderoben være i ro. Ingen lyd eller nye lagrede data.
- [ ] La barn prøve om de oppdager at flere plagg gir flere triks.

## 1.52 · Ett plaggmål

- [x] Gi garderoben en tydelig plass. Samle regler, ukerekke og personlig rekord.
- [x] La barnet velge ett mål fra Meg eller garderoben og gå tilbake til automatisk valg.
- [x] Skill innsendt fra godkjent arbeid. Åpne prøving uten å bytte favoritt eller antrekk.
- [ ] Sjekk med barn om de forstår når de kan vente på en voksen.

## 1.53 · Personlighet og reaksjoner

- [x] La barnet prøve fem personligheter og lagre én på profilen. Behold demping som eget valg.
- [x] Varier korte heiarop mellom uker. Behold innsending som tydelig siste steg.
- [x] Test stille reaksjoner, redusert bevegelse, søsken og eldre klienter.
- [ ] La barn i ulik alder vurdere språk og bevegelser.

## Før publisering

- [ ] Be yngre barn og tenåringer prøve tre ting uten forklaring. Kombiner to plagg, finn ut når et låst plagg blir tilgjengelig, og gå tilbake til forrige stil. Sjekk at de fortsatt finner oppgaver og penger.
- [ ] Test 0, 1, 3, 6, 10 og 15 hele uker, automatisk antrekk, alle gamle valg, første redigering, avbrudd og ny opplåsing. Kontroller at endring av én kategori lar resten være uendret.
- [ ] Test 320 px bredde, nettbrett, tastatur, skjermleser, redusert bevegelse og tydelig valgt tilstand uten å bruke farge alene. Bruk trykkflater på minst 44 × 44 px.
- [ ] Test nettfeil, ny innlogging, to enheter, søsken og samme konto i to familier. Avvis ugyldige og låste plagg også ved direkte lagringsforsøk.
- [ ] Kjør `npm test`, `npm run test:db` og `node scripts/build-site.mjs`. Oppdater hjelpetekster og endringslogg før levering.
