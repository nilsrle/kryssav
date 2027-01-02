# Endringslogg

## 1.81.0 – 2027-01-02

- Barn ser ukens fremdrift og hvilke beløp som er sendt eller godkjent. Neste sjekkliste har en egen starttekst. Gjentatte oppgaver skiller gang fra punkt. Eksempler på ekstrajobber kan brukes som utkast, og Meg får to kolonner på stor skjerm.
- Foreldrene ser usendte beløp, innsendte oppgaver og barnas status før hurtigvalgene. Godkjenning viser navn og total med eventuell bonus, og takk kan åpnes ved behov. Én utbetaling vises uten en ekstra totalsum. Ingen endring i databaseskjema eller betalingsregler.

## 1.80.0 – 2027-01-02

- Redesign av offentlig forside og utloggede innloggingssider: ny toppbar med liggende logo og «Slik fungerer det», to-kolonners hero på desktop med tydelige rolleknapper for forelder og barn, samt interaktiv eksempeluke i minnet der bare godkjente oppgaver gir ukelønn (med skille mellom gjort og godkjent og isolert fra lagret prøvemodus og nettverk). Under heroen følger tre nummererte steg og sammenleggbare vanlige spørsmål, mens ekte prøvemodus («Prøv uten konto»), personvern, kontakt og betinget installasjonsveiledning er bevart.
- Oppdatert foreldre- og barneinnlogging i sentrert hvitt kort med tilbakeknapp i toppen, veiledning om riktig invitert e-post før innloggingsmetodene, sammenleggbar hjelp for familiekode, bevart iOS-hjemskjermrekkefølge og ekte Google-knapp, samt oppdatert barneinngang med fuglen, «Vis kode til en voksen», sammenleggbart 10-tegns kodefelt og e-postinnlogging. Ingen endring i databaseskjema (fortsatt 1.76.0).

## 1.79.0 – 2026-12-30

- «Se forslag etter alder» i eksisterende familier: på **Oppgaver** ligger det nå en sammenfoldet **Se forslag etter alder**-seksjon også for barn som allerede har oppgaver, slik at foreldre enkelt kan hente inspirasjon og legge til flere oppgaver eller hverdagsplikter etter hvert som barnet vokser. Oppgaver og plikter som allerede står på listen markeres med «Allerede på listen» og er huket bort på forhånd, og eksisterende ukebonus beholdes uendret med mindre forelderen aktivt huker av for å erstatte den.
- Mobil- og UU-finpuss fra 375 px gjennomgang: riktig temafarge på fremdriftsstolpen i «Ukeoversikt» (enkel visning), full 44 px trykkflate på hurtigchips og delt-enhet-knapper, tydelig åpne-pil på sammenfoldet forslagsseksjon og renere merking på aktiv kategorifane i Garderoben. Ingen endring i databaseskjema (fortsatt 1.76.0).

## 1.78.0 – 2026-12-30

- Enklere tilkobling av barnets telefon: barnekortene på **Oversikt** viser nå en direkte snarvei **«Koble til [barnets] telefon ›»** for barn som ikke har app-tilgang eller ventende invitasjon ennå. I tilkoblingskortet har hvert valg (e-post, tall fra barnets telefon og engangskode) fått en kort forklaring som viser hva som anbefales uten e-post, sammen med et tips om delt enhet når barnet ikke har egen mobil.
- Ryddigere Garderobe for barn: Garderoben viser nå hvor mange plagg barnet har åpnet totalt og i hver kategori (`Hode`, `Hals`, `Hale`, `Pynt`), skiller låste og åpne plagg tydeligere visuelt med stiplet ramme og lås-merke, viser når automatisk ukeantrekk er på, og fjerner unødvendig hjelpetekst over listen. Ingen endring i databaseskjema (fortsatt 1.76.0).

## 1.77.0 – 2026-12-30

- Delt enhet / barne-modus på forelderens telefon eller nettbrett: foreldre med yngre barn uten egen mobil kan nå åpne en aktiv barnevisning via **La [barnets navn] krysse av her** direkte fra barnekortet på **Oversikt** (eller fra forhåndsvisningen). Barnet kan huke av oppgaver, sjekklister, valgoppgaver og hverdagsplikter, sende inn til godkjenning og se fremdrift, lommebok, sparemål og godkjenningsfeiring – uten tilgang til forelderens innstillinger, utlogging eller konto. Retur til foreldervisning krever en egen bekreftelse. Ingen endring i databaseskjema (fortsatt 1.76.0).

## 1.76.0 – 2026-12-30

- Alderstilpasset barnevisning («Enkel visning» for eldre barn og ungdom): under **Meg → Innstillinger → Visning** kan barnet når som helst velge mellom **Med fugl** og **Enkel visning**. I enkel visning skjules fuglemaskoten i topplinjen, heiarop på Oppgaver og garderobe/pynt, «Fuglen min» erstattes av et nøytralt «Ukeoversikt»-kort med fremdrift og ukerekke, og godkjenningsfeiringen viser beløp og takk uten fugleprat. Alle opptjente plagg og fuglenavn tas vare på hvis man bytter tilbake.
- Ikoner på hverdagsplikter: hverdagsplikter får nå gjenkjennelige ikoner hos både barn og foreldre (inkludert støtte for vanlige plikter som skittentøy, sengetøy og matboks), slik at yngre barn lettere skiller pliktene fra hverandre uten å lese all teksten.
- Database (skjema 1.76.0): ny kolonne `bird_hidden` (`boolean not null default false`) på `public.children` og ny handling `set_bird_hidden` i `public.child_action` i `supabase/schema.sql` og `supabase/migrations/20261230170000_kryssav_1_76_bird_hidden.sql`.

## 1.75.0 – 2026-12-30

- Enklere oppstart for foreldre og nye barn: ved første innlogging uten invitasjoner står «Opprett en ny familie» nå øverst og åpen som standard. Når du legger til flere barn under Mer → Familien → Barn, kan du velge en aldersbasert oppgavepakke direkte i skjemaet, «Ukeplan» starter lukket med tydelig sammendrag og har hurtigvalg for «Hver uke» og «Annenhver uke (to hjem)».
- Tydeligere tilbakemelding på barnets Oppgaver-fane: avhukede rader samles under «Ferdige oppgaver (N)» med statusen «Klar(e) til å sendes inn», sjekkliste-oppgaver viser fremdrift direkte i boksen (`0/3`, `1/3`), og aktive sparemål vises som en kompakt fremdriftsstripe over oppgavene med direkte hopp til sparemålet på Meg.
- Sømløs godkjenning og utbetaling: godkjenningsskjemaet har fått fire ett-trykks hurtigvalg for takk til barnet, og rett etter godkjenning vises et eget «Klar til utbetaling»-kort øverst på Godkjenn med direkte knapper for «Åpne Vipps» og «Marker som betalt». Ingen endring i databaseskjema (fortsatt 1.73.0).

## 1.74.0 – 2026-12-30

- Språk- og begrepsrydding i appen: konsekvent sammensatt norsk skrivemåte («ekstraoppgave» / «ekstraoppgaver») på tvers av barnets Ekstra-fane, oppgaveliste, pausehjelp, varselbeskrivelser og personvernside, samt oppdaterte avlysnings- og feilmeldinger uten eldre «oppdrag»-rester.
- Oppdaterte hjelpe- og personverntekster: varselbeskrivelser, «Ekstra»-hjelp og automatisk innsending gjenspeiler løpende godkjenning, ekstrajobber og spontane bonuser, og «Hva appen lagrer» dekker nå også allerede spart beløp og bonuser.
- Ryddigere hurtigvalg og Mer-meny: snarveien «+ Gi en bonus» står nå ved siden av «+ Ekstrajobb denne uken» rett på Oversikt, Mer-menyen viser ventende foreldreinvitasjoner under Familien og har tydeligere undertittel for «Konto og personvern». Ingen endring i databaseskjema (fortsatt 1.73.0).

## 1.73.0 – 2026-12-30

- Oppsummering per betaler under **Penger** («Fordeling mellom voksne»): viser raskt hvor mye hver voksen har i betalte og ubetalte utbetalinger denne måneden, i år og totalt – både samlet for hele familien (under «Alle») og per barn.
- Spontan påskjønnelse («Gi en bonus»): foreldre kan gi en engangsbonus uten oppgave direkte fra **Penger**, med valgfri hilsen og valg av betaler. Bonusen slår seg inn i eksisterende ubetalt utbetaling for samme barn, uke og betaler (eller oppretter en ny), teller mot sparemålet og barnefeiringen, og påvirker ikke ukens oppgavebonus.
- Database (skjema 1.73.0): ny RPC-funksjon `public.give_bonus` (med varsel til barnet uten hilsen-teksten) i `supabase/schema.sql` og `supabase/migrations/20261230160000_kryssav_1_73_give_bonus.sql`.

## 1.72.0 – 2026-12-30

- Mer fleksible sparemål: barnet kan legge inn valgfritt startbeløp («Allerede spart», f.eks. bursdagspenger eller kontanter) når sparemålet lages eller oppdateres underveis. Fremdriftslinjen viser prosent og fordelingen mellom allerede spart beløp og det som er tjent i KryssAv.
- Feiring og historikk for nådde sparemål: når målet er nådd, fremheves kortet med «Hurra! Målet er nådd!» og snarvei til å starte et nytt mål. Avsluttede mål som ble nådd samles under «Nådde sparemål» på barnets Meg-fane og hos foreldrene under Penger.
- Database (skjema 1.72.0): ny kolonne `start_kr` (`0..50000`, standard `0`) på `public.goals` og bakoverkompatibel oppdatering av `child_action` (`set_goal`) i `supabase/schema.sql` og `supabase/migrations/20261230150000_kryssav_1_72_flexible_goals.sql`.

## 1.71.0 – 2026-12-30

- «Kom i gang»-sjekkliste på Oversikt for nye familier i skymodus: viser status og ett-trykks snarveier for å legge til oppgaver, koble til barnets telefon (åpner «Tilgang til appen» direkte) og slå på varsler når nettleseren støtter det. Kortet forsvinner automatisk så snart alle steg er gjort eller familien har sin første utbetaling, og kan også skjules med «Skjul». Ingen endring i databaseskjema (fortsatt 1.70.0).

## 1.70.0 – 2026-12-30

- Engangsoppgaver fra foreldre («Ekstrajobb denne uken»): foreldre kan legge ut engangsjobber for denne uken rett fra Oversikt eller under Oppgaver – enten til ett barn eller felles («førstemann til mølla») for alle barna med åpen uke. Ekstrajobbene gjentar seg ikke neste uke, gir penger og teller mot ukebonus, men bryter ikke streaken om de ikke tas, og kan fjernes så lenge de ikke er sendt inn eller godkjent.
- Varsler og merking: barn får varsel når en ny ekstrajobb legges ut, og oppgaven merkes som «Ekstrajobb» (eller «Ekstrajobb · Felles») hos barnet og under Godkjenn.
- Database (skjema 1.70.0): ny kolonne `one_off` på `chore_instances`, nye RPC-funksjoner `add_one_off_chore` og `delete_one_off_chore`, samt oppdateringer i `guard_instance`, `maintain_periods`, `child_action` og `week_tasks` i `supabase/schema.sql` og `supabase/migrations/20261230120000_kryssav_1_70_one_off_chores.sql`.

## 1.69.0 – 2026-12-30

- Løpende godkjenning gjennom uken: barnet kan sende inn ferdige oppgaver fortløpende uten at resten av uken stenges eller gir 0 kr, og advarselsdialogen ved delvis innsending er fjernet. Når alle ukens vanlige oppgaver er sendt inn, fryses ukekravene som før.
- Samlet ukesutbetaling: flere godkjenninger i samme uke og for samme betaler slås sammen i én ubetalt utbetaling i Penger-fanen (med alle oppgaver og bonus samlet), mens utbetalinger som allerede er markert som betalt forblir urørt. Barnefeiringen sporer nye godkjente beløp og hilsener også når de slås inn i ukens ubetalte utbetaling.
- Database (skjema 1.69.0): oppdatert `child_action` (`submit_week`) og `approve_week` samt ny delvis indeks `payouts_period_unpaid` i `supabase/schema.sql` og `supabase/migrations/20261230100000_kryssav_1_69_rolling_approval.sql`.

## 1.68.0 – 2026-12-30

- Aldersbaserte oppgavepakker ved familieoppretting og for barn uten oppgaver under Oppgaver: foreldre kan velge barnets alder (brukes bare til forslaget og lagres ikke) eller starte med tom liste. Fire nivåer (5–7, 8–10, 11–13 og 14+ år) med oppgavesummer kalibrert mot norske ukelønnstall, tydelig skille mellom betalte oppgaver og hverdagsplikter uten lønn, sjekkpunkter, valgfri ukebonus og valggruppe for eldre barn. Hver oppgave og plikt kan hukes av eller på før lagring. Ingen endring i databaseskjema (fortsatt 1.66.0).

## 1.67.0 – 2026-12-28

- Ny forside: tydeligere hierarki med fylt hovedknapp, merket eksempelkort (fuglen, oppgaver, sparemål og Vipps-oppgjør), høydepunkter og åpen «Slik fungerer KryssAv»-oversikt uten pilotfase-forbehold.
- «Prøv uten konto» på forsiden lar besøkende teste hele appen lokalt som både barn og forelder, med «Logg inn»-snarvei tilbake til forsiden i prøvemodus-stripen.
- Universell utforming (WCAG 2.2 AA) og innloggingsskjemaer: synlig `<h1>` på forsiden, minst 3:1 kantkontrast på knapper, 44 px trykkflater på bunnlenker og tilbakeknapp, konsekvent norsk inline-validering med `aria-describedby`/`aria-invalid` på `verify-code` og `join-code`, inline plassering av Cloudflare Turnstile, enklere paringstekst for barn og dynamisk sidetittel per steg. Ingen endring i databaseskjema (fortsatt 1.66.0).

## 1.66.0 – 2026-12-28

- Nettverk og offline: midlertidige nettverks- og tidsavbruddsfeil ved gjenopptakelse beholder sist lastede familievisning og henter automatisk inn igjen når enheten er på nett. Offline-banneret sier nå tydelig at endringer krever nett, og service workeren avbryter installasjonen og rydder halvferdig cache ved HTTP-feil på precache.
- Pålitelighet og sanntid: `submitChoices` beholder resynkronisert skytilstand ved delvis lagringsfeil, kritiske RPC-kall har konsekvent `catch` og `setBusy()`, og sanntidsoppdateringer venter mens åpne dialoger, garderoben eller tilbakemeldingskvitteringen er aktiv.
- Null-sikring og ytelse: trygge oppslag i garderoben og oppgaveskjemaet, gjenbruk av `vm.index` i `periodSummaries` og foreldre-/barnevisninger, enklere `updatePush` uten dobbel full-render, samlet `input`-lytter, case-insensitiv `delete-email`, statisk `stateFromTables`-import og valgfri `GITHUB_TOKEN` i `npm run check:feedback`.
- Database (skjema 1.66.0): `submit_feedback` bruker ikke opp timens kvote ved idempotent gjensending av samme `p_id`, har et globalt tak på 200 meldinger i timen, og `kryssav_private.feedback` har indekser for uvarslede og tidsstemplede rader.

## 1.65.2 – 2026-12-22

- Delte opp visningene for konto og garderobe og flyttet oppgaveskjemaet til en egen modul. Ingen endring i betalingsregler eller databaseskjema.
- Kortere README med egne veiledninger for bruk og drift. Testene sjekker lokale Markdown-lenker og overskriftsankre.
- Ny [oppstartsmåling i Chrome](docs/ytelse.md) med syntetisk historikk.

## Utviklerverktøy

- Netim-testen prøver én annen maskin hvis første forsøk fikk tidsavbrudd før tilkobling. [Videresending til innboksen](docs/tilbakemelding.md#bekreftet-levering-22-desember-2026) ble bekreftet 22. desember 2026.
- Git bruker LF for tekstfiler. GitHub tester mobilflyten i Chrome med syntetiske data. Mobiltesten bytter service worker og kontrollerer lagret antrekk og betaling etter omstart uten nett.
- `npm run check:feedback` sjekker GitHub for manglende e-postoppsett uten å sende meldinger.

## 1.65.1 – 2026-12-22

- Varsler om tilbakemeldinger går gjennom Netim SMTP fra hei@kryssav.no til kontakt@kryssav.no. Personvernerklæringen er oppdatert.
- Egen test av SMTP uten familiedata. Mislykkede sendinger blir i køen. Ingen databaseendring.

## Dokumentasjon etter 1.65.0

- Samlet åpne oppgaver i [prosjektplanen](docs/prosjektplan.md). Eldre planer, analyser og gjennomganger finnes i [Git-historikken](https://github.com/nilsrle/kryssav/tree/f5bceb8cb76f4fa07e864c826beefbee64c08dba).
- Rettet veiledningen for databaseoppgraderinger, godkjenning, varsler og tilbakemeldinger.

## 1.65.0 – 2026-12-22

- Innloggede foreldre og barn kan sende tilbakemeldinger fra Mer og Meg. Innloggingssiden har en kontaktlenke.
- Nytt skjema 1.65.0 lagrer tilbakemeldinger separat. Bare foreldre kan be om svar. Varsling og opprydding følger påminnelsesjobben.
- Før publisering må migreringen kjøres og avsenderdomene og sendenøkkel konfigureres. Se [driftsbeskrivelsen](docs/tilbakemelding.md).

## 1.64.0 – 2026-12-21

- Oppgaver og Uker har en kompakt barnevelger. Uker viser fremdriften én gang. Oversikt beholder familiekortene og Penger beholder «Alle» og beløpene per barn.
- Under Familien kan du åpne barnets ukeplan, betaling, ukebonus, påminnelse, tilgang og pause hver for seg. Fra den faste betalingsplanen kan du gå rett til betaler for denne uken.
- Når både oppgaver og forslag venter, har Godkjenn to snarveier med antall. Utkast blir stående mens du hopper mellom gruppene.
- Endringen gjelder visningen. Databaseskjemaet er fortsatt 1.62.0. Betalingsregler og historikk er uendret.

## 1.63.0 – 2026-12-21

- Meg viser ukerekken, personlig rekord og neste plagg direkte. Barnet velger plaggmål i garderoben. Navn, personlighet, favoritt og automatisk antrekk ligger under Flere valg.
- Prøving av et låst plagg lar det valgte antrekket stå. Forhåndsvisning og lagring følger rullingen på mobil.
- Oppgaver har én fremdriftsteller. Delvis innsending samler gjentakelser og forklarer når uken ikke blir hel.
- Avtalt ekstraarbeid, til godkjenning, godkjent, til utbetaling og betalt vises hver for seg. Meg skiller tidligere utbetalinger fra ukens bonus.
- Ingen endring i opptjening, betalingsregler eller databaseskjema. Skjemaet er fortsatt 1.62.0.

## 1.62.0 – 2026-12-16

- Klient: trygg `localStorage`-håndtering i privat modus, innstrammet `safeImage` til kun inline bilder, sikker `ensureClient` med auth-lytter, opprydding av objekt-URL-er og raskere tegning av foreldrevisninger og konfetti.
- Tilgjengelighet og tregt nett: feiringsmodalen bruker native `<dialog>`, skykall har 20 s tidsavbrudd, appen viser frakoblet-varsel og `aria-busy`, og delvise lagringsfeil laster siste tilstand fra skyen på nytt.
- Database (skjema 1.62.0) og varsler: `push_outbox` bruker lån + `push_ack` i stedet for sletting før levering, `send-push` krever familiemedlemskap, `approve_week` fjerner taus `on conflict do nothing`, `child_action` låser uken og sorterer deterministisk, `allowed_emails` har case-insensitiv unikhet og 11 manglende FK-indekser er lagt til.
- Påminnelsesjobben deler opp bolker over 1000 mot `queue_reminders` (som peker direkte til fanen `penger`), og både jobben og Cloudflare-workeren har tidsavbrudd, opprydding av svarstrømmer og `traces` aktivert.

## 1.61.0 – 2026-12-16

- Kortere startfil for kodeagenter, kodekart, prioriteringer og felles rutine for å fortsette på en ny enhet.
- Generert prosjektstatus og kommandoer for å klargjøre en utgivelse og kontrollere produksjon.
- GitHub Pages verifiserer alle filene på kryssav.no etter utrulling. Ingen endring av appfiler eller databaseskjema.

## 1.60.0 – 2026-12-16

- `npm run assets` beregner cacheversjonen og oppdaterer adressene, importkartet og CSP-hashen samlet. Testene stopper publisering ved utdaterte filer.
- Første versjonerte migrering dekker det allerede installerte skjemaet 1.59.0. Ingen ny databaseendring i 1.60.
- JavaScript og PostgreSQL tester de samme ni tilfellene for valg av betaler.

## 1.59.0 – 2026-12-16

- Appen henter et sammendrag per uke. Tidligere uker beholder navn, beløp og status for hver oppgave. Oppgaver som venter på godkjenning, har fortsatt alle detaljer.
- Ny databasevisning `week_tasks` i skjema 1.59.0. Originalene er uendret og brukes ved eksport.

- Ved åpning av en familie henter appen bare dagens pliktkryss og påminnelser. Tidligere dager er fortsatt med i JSON-eksporten.
- Appen henter historikken på nytt før eksport og sletting i skyen. Den avbryter slettingen hvis den oppdager manglende sider eller overlapp i dataene.

## 1.58.0 – 2026-12-16

- Appen ignorerer forsinkede sanntidshendelser fra en familie du har forlatt, også når du bytter tilbake til samme familie.
- Lagring av innloggingssteget og rydding ved utlogging er samlet i en egen modul. Full og delvis innlasting deler kode for å holde familiedata adskilt.
- Garderoben har en egen modul for å prøve plagg, velge favoritt og klargjøre lagring. Fuglemål og fugleinnstillinger har egne funksjoner. Ingen endring i opptjening eller database.

## 1.57.0 – 2026-12-16

- Når barnet krysser av, beholder appen uendrede oppgavekort, tastaturfokus og en åpen «Ferdig»-liste. En bekreftelse fra sanntid med samme data utløser ingen ny tegning.
- Appen lager færre kopier av historikken og hopper over uendrede uker, oppgaver og utbetalinger når den planlegger lagring. Databaseskjemaet er fortsatt 1.55.0.

## 1.56.0 – 2026-12-16

- Appen henter uavhengige data samtidig ved innlogging og familievalg. Den sjekker fortsatt tilgangen før den henter familiens oppgaver.
- Ved kontobytte eller utlogging under oppstart forkastes det gamle svaret. Supabase forblir på 1.55.0.

## 1.55.0 – 2026-12-16

- Et vanlig kryss eller sjekklistepunkt henter nå den oppdaterte oppgaven i samme svar. Hvis flere rader endres, henter appen barnets data på nytt.
- Når to enheter krysser av ulike punkter på samme oppgave samtidig, leser den andre enheten sjekklisten etter at den første har lagret.
- Supabase er oppdatert til 1.55.0. Eldre klienter kan fortsatt bruke `child_action`.

## 1.54.0 – 2026-12-16

- Appen viser ferske svar selv om telefonen bruker tid på å lagre en kopi til bruk uten nett.
- Barnets sider beregner fuglens fremgang én gang per visning. «Meg» lager detaljer bare for de åtte ukene som vises. Hele historikken ligger fortsatt til grunn for penger, rekorder og plagg.

## 1.53.0 – 2026-12-16

- Barnet kan prøve fem personligheter under «Meg → Innstillinger for fuglen». Valget påvirker hilsenen, bevegelsene og hvordan fuglen heier på Oppgaver.
- Tidligere demping beholdes. «Stille» skjuler snakkebobler. Redusert bevegelse gir en reaksjon uten animasjon.
- Kjør `supabase/schema.sql` før publisering for å lagre valg av personlighet på barnets profil.

## 1.52.0 – 2026-12-16

- «Fuglen min» viser ett plaggmål med fremgang og «Prøv». Barnet kan velge mål på Meg eller i garderoben. «Slik får du plagg» samler regler, ukerekke og rekord.
- Når barnet har sendt inn nok arbeid, vises «Venter på godkjenning». Godkjenning er fortsatt nødvendig for å få plagget.
- Kjør `supabase/schema.sql` før publisering for å lagre målet på barnets profil.

## 1.51.0 – 2026-12-16

- På «Meg» kan barnet trykke på fuglen for å se et triks. Med flere plagg viser fuglen ett triks om gangen. Uten plagg hilser den.
- Triksene er lydløse. Ved redusert bevegelse vises en kort melding uten animasjon.

## 1.50.0 – 2026-12-16

- «Prøv juleantrekk» viser nisselue, juleskjerf og snøfnugg i desember. Plaggene kan velges enkeltvis hele året.
- Barnet kan lagre ett favorittantrekk, prøve det igjen og endre eller fjerne det.
- Kjør `supabase/schema.sql` før publisering. Det legger til `children.bird_favorite` og oppdaterer `child_action`.

## 1.49.0 – 2026-12-16

- Barnet får solbriller, hodetelefoner og kappe etter 25, 50 og 100 godkjente oppgaver. Første godkjente oppgave barnet selv har foreslått og utført, gir detektivhatt.
- Tidligere innsats teller fra start. Nye plagg feires samlet. Barnet ser hvilket plagg som byttes ut.
- Oppdater `child_action` og skjemaversjonen med `supabase/schema.sql` før publisering.

## 1.48.0 – 2026-12-16

- «Kle på fuglen» på Meg åpner garderoben. Barnet kan kombinere plagg, prøve låste plagg, avbryte eller lagre. Caps og halstørkle er tilgjengelige fra start.
- Lommeboken viser pengene uten myntreiret. «Se mer» viser fortsatt hva barnet har tjent totalt.
- Tidligere antrekk beholdes. Kjør `supabase/schema.sql` før publisering for å lagre kombinasjoner på barnets profil.

## 1.47.0 – 2026-12-16

- Innloggingssiden informerer om pilotfasen og hvordan vi ivaretar opplysningene til familien.
- Fuglen heier ved fire milepæler under Oppgaver. Barnet kan dempe meldingene.
- «Fuglen min» på Meg viser ukens oppgaver, neste antrekk, uker på rad og personlig rekord. Godkjenning feirer nye antrekk og rekorder. Bonus står ved pengene, og siste takk er synlig på Meg.
- Barnet kan gi fuglen navn, hilse på den og velge et opptjent antrekk. Valgene følger barnet i den enkelte familien. Kjør `supabase/schema.sql` før klienten publiseres.

## 1.46.0 – 2026-12-15

- Installasjonsruten viser appikonet og veiledning for enheten. Den ligger under «Slik fungerer KryssAv» og åpner hjelp hvis nettleseren avviser installasjonen.
- «Ikke nå» skjuler ruten på forsiden i denne nettleseren. Mer og Meg → Innstillinger beholder installasjon og hjelp.
- Nettleserbuffer 76. Ingen databaseendring.

## 1.45.2 – 2026-12-15

- «Slik fungerer KryssAv» forklarer oppgaver med og uten lønn, barnas egne forslag, godkjenning og betaling, sparemål og ukeplaner i ett eller to hjem. De fem punktene ligger sammenfoldet under rollevalgene. Nettleserbuffer 75.

## 1.45.1 – 2026-12-15

- Forsiden viser «Små oppgaver. Stor mestring.» og en kort forklaring under logoen, før valget mellom forelder og barn. Nettleserbuffer 74.

## 1.45.0 – 2026-12-15

- «Jeg er forelder» forklarer hvilken e-post som hører til invitasjonen, og når familiekoden brukes. Ugyldig e-post får norsk veiledning ved feltet.
- «Jeg er barn» skiller mellom et tall som vises til en forelder, en kode barnet har fått, og egen e-post. Barnet beholder sin veiledning gjennom innloggingen.
- Velkomsten viser invitasjoner først og har egne valg for å bli med eller opprette familie. Ved feil kan du rette familiekoden eller navnene i samme skjema.
- Nettleserbuffer 73. Databasen er uendret.

## 1.44.0 – 2026-12-15

- Under Ekstra får barnet tre korte spørsmål om oppgaven, hvordan den skal gjøres og ønsket pris. Flere eksempler ligger bak «Vis eksempler».
- Meg viser først hva barnet skal få og hvor mye som gjenstår til sparemålet. Barnet kan åpne «Lag sparemål» når det vil, og rette et ugyldig beløp uten å miste teksten.
- Barnet ser «uker på rad». Tidligere uker, betalinger og takk er samlet i en liste som barnet kan åpne.

## 1.43.0 – 2026-12-15

- Oppgaver viser det som gjenstår først. Hele rader som barnet har fullført, samles under «Ferdig» frem til innsending.
- Oppgaver med sjekkliste viser antall punkter fra start. Barnet krysser av ett punkt om gangen. Siste punkt fullfører oppgaven. Hver gjentakelse har sin egen liste.
- Oppgaver og Meg viser fremdrift mot bonus og skiller mellom fullført arbeid og bonus som en voksen har godkjent.

## 1.42.0 – 2026-12-15

- Barn og foreldre teller også oppgaver barnet fortsatt må velge. Barnet ser antall først og kan gå rett til valget.
- Før delvis innsending ser barnet hva som blir stengt og kan fortsette med oppgavene. Påminnelsen ber barnet se over listen før innsending.
- Ekstra viser «Godkjent» og en lenke til pengene på Meg. For delvis betalte uker viser Meg både betalt beløp og hva barnet har til gode.
- Forslag i Ekstra beholdes ved fanebytte for samme barn i samme økt.

## 1.41.0 – 2026-12-15

- «Flere detaljer» tar med navn og pris fra Ny oppgave. Tilbake gjenoppretter de opprinnelige feltene.
- Oppgaver viser beløpet på ukelisten når det skiller seg fra planen eller inkluderer ekstraoppgaver.
- Under Godkjenn viser en oppsummering oppgaver, eventuell bonus, samlet beløp og betaler før godkjenning.
- «Godta forslag» avtaler en ekstraoppgave. Arbeidet godkjennes separat når barnet har sendt det inn.

## 1.40.0 – 2026-12-15

- Foreldre åpner Vipps, kopierer beløp og registrerer betaling under Penger. Med flere barn viser «Alle» familiens ubetalte beløp. Velg et barn for å se lommebok, sparemål og tidligere utbetalinger.
- Godkjenn samler innsendte uker og forslag. Etter godkjenning åpner «Se utbetaling» det aktuelle beløpet i Penger. Den samme snarveien finnes under Se uker.
- Betalingspåminnelser åpner Penger. Varsler om innsendte uker åpner fortsatt Godkjenn.

## 1.39.0 – 2026-12-15

- Foreldre starter på Oversikt med fremdrift, frist og betaler for hvert barn. Snarveier til godkjenning og utbetaling vises når noe venter.
- «Se uker» åpner barnets uke og historikk. Hver oppgave vises én gang med status og beløp. «Betaling denne uken» samler betalingsvalgene.
- Foreldre kan åpne barnets side fra Oversikt og komme tilbake til samme fane etter forhåndsvisning.

## 1.38.0 – 2026-12-15

- Barnekortet og Uker teller også det som ikke ble gjort. Oppgaver som et søsken tok, holdes utenfor.
- Penger åpner riktig utbetaling først under Godkjenn. Kontroller barn, beløp og betaler før du registrerer betaling.
- Under Uker kan en forelder endre planen og deretter flytte en ubetalt utbetaling med egen bekreftelse. Betalte beløp beholder historikken.
- Faner åpner øverst. Foreldre får spørsmål før de forlater endrede skjemaer. En påbegynt takk beholdes når en oppgave sendes tilbake og andre fortsatt venter.
- Tydeligere ord for mulig ukelønn, tilkobling av barnets telefon og påminnelser.

## 1.37.1 – 2026-12-15

- KryssAv beholder skjermbildet ved synkronisering uten synlige endringer. Varselstatus oppdateres der den vises. En ny versjon av appen avbryter ikke lenger en åpen side med automatisk omlasting.

## 1.37.0 – 2026-12-15

- Oppgaver har nå ukesbeløp, pluss og minus for antall ganger, egen sjekkliste og valgfri forklaring med bilde. Trykk på ikonet for å bytte det.
- «La barnet velge mellom oppgaver» samler valgene i oppgavelisten. Foreldre velger fra listen og trenger ikke skrive et gruppenavn.
- Skjemaet spør før du forkaster endringer. Eldre oppgaver merket «Ditt område» beholder merkingen ved vanlig redigering.

## 1.36.1 – 2026-12-15

- Automatisk lagring etter innlasting og synkronisering viser ikke lenger «Lagret.» hos foreldre.

## 1.36.0 – 2026-12-15

- Familien viser barna først. Åpne en person for å redigere, se betalingsansvar og administrere tilgang. Felles innstillinger kan foldes ut.
- Nye foreldre inviteres med e-post eller engangskode og trenger en egen bekreftet konto. Ventende invitasjoner kan deles og trekkes tilbake.
- Hvert barn har én fast betaler eller en valgt gruppe som bytter på. Nye foreldre påvirker ikke eksisterende rotasjoner. Ukens overstyring og historiske utbetalinger beholdes.
- Kjør `supabase/schema.sql` før publisering. Database 1.36.0, nettleserbuffer 62.

## 1.35.0 – 2026-12-14

- **Familien.** Samler Foreldre, Barn og Felles innstillinger. Foreldreraden viser hvem som betaler og status for koblet appkonto. Eksisterende kontoer kan kobles uten å endre tilgang.
- **Oppgaver.** Beløpsfeltet er tomt når en forelder legger til en oppgave.
- **Database.** Kjør `supabase/schema.sql` for kontokoblingen på foreldreraden og automatisk kobling av oppretteren i nye familier.
- **Service worker.** Cache `kryssav-v61` og `?v=61`.

## 1.34.3 – 2026-12-14

- **Beløp.** Oppgaver og barnets side forklarer forskjellen mellom oppgaveoppsettet, den faktiske ukelisten og beløpet barnet har huket av. Penger viser hva som er huket av, til godkjenning, godkjent, til utbetaling og betalt. Bonus vises for seg.
- **Service worker.** Cache `kryssav-v60` og `?v=60`.

## 1.34.2 – 2026-12-14

- **Bonus.** Nye barn starter uten bonus, også det første barnet i en ny familie. Foreldre kan slå på «Bruk ukebonus» under Betaling. Eksisterende innstillinger beholdes.
- **Database.** Kjør `supabase/schema.sql` på nytt for å endre standardverdiene for nye barn. Ingen eksisterende bonusverdier oppdateres.
- **Service worker.** Cache `kryssav-v59` og `?v=59`.

## 1.34.1 – 2026-12-14

- **Uker.** Ukesammendraget og detaljene skiller mellom oppgaver som er huket av og oppgaver som gjenstår, også før uken er sendt inn.
- **Service worker.** Cache `kryssav-v58` og `?v=58`.

## 1.34.0 – 2026-12-14

Et barn kobles til der barnet står. Brukeren spurte: «Hvorfor kan jeg legge til et barn under barn i mer menyen, men uten adresse, og under kontoer og personvern? Det gir ikke mening», og svarte «Ja, lag det. Sjekk også om dette burde gjøres likt for de voksne». **Bare appen. Databasen er fortsatt 1.33.1, så `schema.sql` trenger ikke kjøres.**

- **Telefonen til barnet.** Mer → Barna → barnet har et nytt kort, «Telefonen til Mia». Det viser e-postene og telefonene som er koblet til barnet, med «Del» og «Fjern», eller «Ingen telefon er koblet til Mia ennå.». Under står «Hvordan skal Mia logge inn?» med **E-post**, **Tall** (bare med `codeLogin`) og **Kode**. Barnet er valgt, så forelderen skriver bare e-posten eller tallet. «Del invitasjonen» kommer rett under. Feil og beskjeder fra kortet står på kortet, ikke øverst på siden.
- **Rett etter et nytt barn.** Når et nytt barn er lagret, står skjermen åpen og spør øverst: «Skal Emil ha appen på sin egen telefon?», med E-post, Tall, Kode og «Senere». I prøvemodus er det som før.
- **Konto og personvern.** «Hvem er med» viser fortsatt alle kontoene, også barnas. «Legg til en person» heter nå «Legg til en voksen» og har bare **E-post** og **Kode**. E-postskjemaet har ikke «Rolle» eller «Hvilket barn?», og koden er alltid for en voksen. Linjen «Et barn kobler du til under Barna. Trykk på barnet der.» har knappen «Gå til Barna».
- **Rollen byttes ikke ved et uhell.** En e-post som er forelder, kan ikke legges inn som barn, og en barnekonto kan ikke legges inn som voksen. Appen sier at kontoen må fjernes først. Før gjorde «Rolle»-valget det uten å spørre.
- **Tekstene.** Telefonen til barnet sier at tallet skrives under Mer → Barna. Velkomsten ber en voksen legge inn e-posten «i KryssAv». En barnekonto uten barn får beskjed om at en forelder kobler den til under Mer → Barna. En telefon uten e-post får vite at koden lages «i KryssAv, under Mer».
- **De voksne.** Brukeren ba om en vurdering av om de voksne bør gjøres likt. De voksne under Familien (navn og hvem som betaler) er ikke koblet til kontoene i databasen. Et kort per voksen krever den koblingen, så det er ikke gjort her. Konto og personvern er nå stedet for de voksnes kontoer.
- **Service worker.** Cache `kryssav-v57` og `?v=57`.
- Testene: ny test for kortet i `js/render.test.js` (kontoene til barnet, skjulte felt, beskjeder på kortet, spørsmålet etter et nytt barn, prøvemodus og tekst som prøver å bli HTML), og testene for koder, tall og Konto er skrevet om.

## 1.33.1 – 2026-12-14

Rettelse: en forelder kan legge til et barn igjen. Brukeren sa: «Jeg fikk ikke lagret ett nytt barn i familien min. Hvorfor? Jeg var på foreldre profilen», og svarte «Ja» til rettingen. **Databasen er 1.33.1. Kjør `supabase/schema.sql` før appen publiseres.**

- **Feilen (RLS-01).** Fra 1.20.0 til 1.33.0 avviste databasen et nytt barn fra appen med «new row violates row-level security policy for table children». Appen lagrer et nytt barn med upsert og ber om id-en tilbake. Da sjekker Postgres den nye raden mot regelen for å lese barn. Regelen slo opp barnet i `children` med `visible_children`, og den ser ikke en rad som lages i samme setning. Det første barnet i en familie lages av `create_family`, så det virket. Databasetestene la til barn uten å be om dem tilbake, så de fanget det ikke.
- **Databasen (1.33.1).** `children_read` slipper en forelder i familien gjennom på `family_id` først: `family_id in (select parent_families()) or id in (select visible_children())`. Et barn ser fortsatt bare seg selv, og en som ikke er forelder i familien, ser ingen barn der.
- **Appen.** Trenger databasen 1.33.1, så foreldrene får beskjed hvis `schema.sql` ikke er kjørt.
- **Service worker.** Cache `kryssav-v56` og `?v=56`.
- Testene: `supabase/test/21-nytt-barn.sql` lagrer et barn slik appen gjør, med `on conflict` og `returning`, og feiler med den gamle regelen. Ny sjekk i `99-etter-ny-kjoring.sql`.

## 1.33.0 – 2026-12-14

Pause eller ferieuke for et barn (F-01). Brukeren valgte det fra listen over hva som er neste: «1». **Databasen er 1.33.0. Kjør `supabase/schema.sql` før appen publiseres.**

- **Appen for de voksne.**
  - Mer → Barna → barnet har et nytt kort, «Pause». Velg «Fra» og «Til og med» blant ukene barnet er hos dere, og trykk «Sett på pause». En pause kan vare i høyst et år.
  - «Avslutt pausen nå» tar bort pausen fra og med uken som pågår. «Ta bort pausen» fjerner en pause som ikke har startet.
  - Under Barna står «Pause til 27. desember» eller «Pause fra … til …» på barnet. Under Uker står «Pause» på uken, og «Ingen oppgaver og ingen påminnelse denne uken.».
- **Appen for barnet.**
  - Øverst står «Pause til …». Listen har kortet «Pause denne uken»: «Streaken din står stille til pausen er over.» Barnet kan ikke velge oppgaver.
  - Har barnet huket av noe før pausen, kan det fortsatt sende det inn.
  - Meg sier «Pause denne uken. Streaken står stille.», og bonusen vises ikke.
- **Reglene.**
  - En uke på pause har ingen oppgaver og gir ingen påminnelse til barnet. Den verken teller eller bryter uker på rad.
  - Settes pausen midt i uken, blir det som er huket av, sendt inn eller godkjent, stående, og det samme gjør egne oppdrag. Det som ikke er huket av, forsvinner. Tas pausen bort, kommer det tilbake.
  - Et oppdrag som godkjennes under pausen, venter til første uke uten pause.
  - En uke som er over, endres ikke når pausen endres.
  - Påminnelsen om betaling går som før.
- **Databasen (1.33.0).**
  - `children.pause_from` og `pause_until`, med regelen `children_pause_check` (begge eller ingen, slutt etter start, høyst 366 dager).
  - `periods.paused`. `maintain_periods` setter den bare på en uke som ikke er stengt, tømmer kravene og fjerner åpne oppgaver som ikke er huket av, og hopper over nye oppgaver og oppdrag. En ny kjøring endrer ingenting.
  - `child_action('pick')` avviser en uke på pause. `answer_offer` legger ikke oppdraget i en uke på pause. Et barn kan ikke endre `paused`.
- **Personvern.** Erklæringen og listen under Konto og personvern sier at appen lagrer hvilke uker barnet har pause.
- **Service worker.** Cache `kryssav-v55` og `?v=55`.
- **Rekkefølgen.** Kjør `schema.sql` først, og publiser appen etterpå. Publiseres appen først, sier den at databasen er for gammel når en forelder lagrer. 1.32.0 av appen virker med den nye databasen.
- Testene: `supabase/test/20-pause.sql` (regelen, vedlikeholdet, valg, oppdrag, tilgang og at en ny kjøring ikke skriver), nye sjekker i `99-etter-ny-kjoring.sql`, og nye tester i `js/logic.test.js`, `js/render.test.js`, `js/storage.test.js` og `scripts/remind.test.mjs`.

## 1.32.0 – 2026-12-14

Varsler på telefonen, versjon 3: påminnelsen kommer som varsel. Brukeren sa ja: «Vil du at jeg skal starte versjon 3, der påminnelsen sendes som push-varsel?» – «ja». **Databasen er 1.32.0. Legg ut `send-push` på nytt, kjør så `supabase/schema.sql`, og publiser appen til slutt.**

- **Påminnelsen.**
  - Barnet får påminnelsen som varsel på sin egen telefon, på dagen og klokkeslettet som gjelder for barnet, og på siste dag i uken, når noe ikke er sendt inn. Tekstene er de samme som før ntfy ble fjernet: «En liten påminnelse» eller «Siste dag i uken». Et trykk åpner Oppgaver. Søsken og de voksne får den ikke.
  - Er en ukelønn ikke markert som betalt dagen etter, får alle de voksne med varsler en påminnelse på familiens tid: «Ukelønn som ikke er betalt» / «Ola venter på 120 kr. Nils skal betale. Trykk «Marker som betalt» i appen når pengene er sendt.». Navnet på den som betaler, står bare når familien har mer enn én voksen. Et trykk åpner Godkjenn.
  - Hver påminnelse kommer høyst én gang. Har barnet ikke slått på varsler, merkes den ikke, så barnet får den hvis varsler slås på senere samme dag.
- **Appen.**
  - «Påminnelsen sendes ikke ennå» er borte. Under Mer → Varsler står hvem som får påminnelsen og når. Barnet ser at den kommer som varsel når varsler er på.
  - Teksten om varsler sier at de voksne også får varsel når en ukelønn ikke er betalt dagen etter, og at barnet får en påminnelse når det har noe igjen i uken.
  - Den gule stripen når påminnelsen ikke har kjørt på tre timer, sier også at påminnelser ikke sendes før den kjører igjen.
- **Databasen (1.32.0).**
  - `queue_reminders(p_items)` er bare for `service_role`. Den merker påminnelsen i `reminder_log` eller `pay_reminders` og legger varselet i kø i samme transaksjon, så den kommer høyst én gang, også når to kjøringer overlapper. Den hopper over slettede familier, barn og utbetalinger i andre familier, utbetalinger som er betalt, og en dag som ikke er i dag eller i går. Den godtar høyst 1000 påminnelser.
- **Påminnelsesjobben** (`scripts/remind.mjs`).
  - Leser tabellene igjen, med bare kolonnene som trengs, regner ut påminnelsene med `reminderPlan` og `payerReminders`, og gir dem til `queue_reminders`.
  - Ber `send-push` sende køen hver gang den kjører. Det som ligger igjen etter en feil, sendes neste gang.
  - En secret-nøkkel (`sb_secret_...`) sendes bare i `apikey`, slik Supabase vil ha den. En eldre `service_role`-nøkkel sendes i begge hodene, som før.
  - Loggen har bare tall: familier og barn, påminnelser i kø, og varsler sendt, feilet og fjernet.
  - Svarer `send-push` 401 eller 403, er den ikke lagt ut på nytt. Da blir kjøringen rød med beskjed om det. Med en database eldre enn 1.32.0 blir det en gul advarsel, og ingenting merkes.
- **Sendefunksjonen** (`send-push`). Godtar også service-nøkkelen fra påminnelsesjobben, i `apikey` eller `Authorization`. Den sammenlignes med nøklene Supabase gir funksjonen, med SHA-256 og på konstant tid. Innloggede brukere sjekkes som før. **Må legges ut på nytt.**
- **Personvern.** Erklæringen og listen under Konto og personvern sier at databasen lagrer hvilke dager påminnelsen ble sendt til et barn, og når de voksne fikk påminnelse om en utbetaling.
- **Service worker.** Cache `kryssav-v54` og `?v=54`.
- **Rekkefølgen.** Legg ut `send-push` først, kjør så `schema.sql`, og publiser appen. Publiseres appen før `schema.sql` er kjørt, sier påminnelsesjobben i loggen at påminnelsene ikke er sendt, og foreldrene får en gul stripe. Er `send-push` ikke lagt ut på nytt, blir kjøringen rød. 1.31.0 av appen virker med den nye databasen.
- **Nøkkelen.** Supabase slutter å godta den eldre `service_role`-nøkkelen i løpet av 2026. Bytt `SUPABASE_SERVICE_ROLE_KEY` i GitHub til en secret-nøkkel før det.
- Testene: `supabase/test/19-paminnelse-som-varsel.sql` (merking, mottakere, høyst én gang, andre familier, grensene og tilgang), nye sjekker i `01-tilgang.sql` og `99-etter-ny-kjoring.sql`, `scripts/remind.test.mjs` skrevet på nytt, og nye sjekker i `scripts/push.test.mjs`, `scripts/rest.test.mjs`, `js/logic.test.js`, `js/render.test.js` og `js/storage.test.js`.

## 1.31.0 – 2026-12-14

Varsler på telefonen, versjon 2: varsler til barna. Brukeren sa ja: «Vil du at jeg starter på versjon 2, varsler til barna?» – «ja». **Databasen er 1.31.0. Kjør `supabase/schema.sql` etter at appen er publisert.** Sendefunksjonen `send-push` er den samme som i 1.30.0.

- **Appen.**
  - Barnet har «Varsler på telefonen» øverst under Meg → Innstillinger, med de samme knappene som de voksne: «Slå på varsler på denne telefonen», «Send testvarsel» og «Slå av på denne telefonen».
  - Teksten sier hva barnet får varsel om: «Du får varsel når uken er godkjent, når en oppgave må gjøres på nytt, og når en voksen svarer på en ekstra oppgave du har foreslått.» Bak «?» står det at en beskjed eller takk fra de voksne ikke står i varselet.
  - Er varsler ikke satt opp, står det «Varsler er ikke satt opp for KryssAv ennå.» hos barnet, uten hvor nøkkelen legges inn.
  - Ved påminnelsen står «Påminnelsen sendes ikke ennå. Tiden du velger, brukes når den kommer.» i stedet for «Du får ingen varsler ennå».
  - Etter at en voksen har godkjent uken, sendt en oppgave tilbake, godkjent, gitt motbud på, avslått eller avlyst et anbud, ber appen Supabase sende varslene. En feil der stopper ikke det den voksne gjorde.
  - Et trykk på et varsel åpner Oppgaver eller Ekstra hos barnet, i riktig familie. En fane som ikke finnes for rollen, gir forsiden.
  - Hos de voksne sier «?» under Varsler at barna kan slå på sine egne varsler under Meg og Innstillinger.
  - Når barnet åpner Innstillinger, sjekker appen om telefonen fortsatt har abonnementet.
- **Databasen (1.31.0).**
  - `push_outbox` har kolonnen `child_id`. Et varsel har nøyaktig én mottaker: familien (de voksne), en konto (testvarselet) eller et barn (`push_outbox_target`). Det gamle kravet uten navn (`push_outbox_check`) er borte.
  - Den interne `queue_child_push` legger et varsel i kø til barnet, bare når barnet har slått på varsler. `push_take` sender det bare til telefonene til kontoene som er det barnet (`members.role = 'child'`), aldri til søsken eller de voksne.
  - `approve_week` gir «Uken er godkjent» / «Så fint! Du fikk 30 kr.». Med en takk står det i tillegg «Åpne appen, du har fått en hilsen.». Takken står ikke i varselet.
  - `send_back` gir «Se på oppgaven igjen» (eller «oppgavene») / «Gjelder: Oppvask. Les beskjeden i appen, rett det og send inn på nytt.». Er uken over, «Oppgaven ble ikke godkjent» / «… Uken er over, så det gir ingen penger.». Beskjeden står ikke i varselet.
  - Triggeren `push_mission_answer` (`queue_mission_push`) gir barnet varsel når en voksen sier ja til et anbud, gir motbud, sier nei eller avlyser det. Det barnet gjør selv (`child_action`), gir ikke barnet et varsel. Beskjeden fra den voksne står ikke i varselet.
  - Avlysing var ikke med i planen. Det er lagt til fordi barnet ellers ikke får vite at et godkjent oppdrag er borte.
- **Personvern.** Erklæringen sier at både voksne og barn kan slå på varsler.
- **Service worker.** Cache `kryssav-v53` og `?v=53`.
- **Rekkefølgen.** Publiser appen først, og kjør så `schema.sql`. 1.31.0 av appen virker med databasen 1.30.0, men viser en gul stripe hos de voksne, og barna får ingen varsler før databasen er 1.31.0. 1.30.0 av appen virker med den nye databasen. Barna har da ingen knapp, og varslene sendes neste gang noen ber Supabase sende.
- **Ikke med ennå.** Påminnelsen sendes ikke (versjon 3).
- Testene: `supabase/test/18-varsler-til-barna.sql` (tekster, mottakere, at beskjeder ikke står i varselet, og tilgang), nye sjekker i `01-tilgang.sql`, `99-etter-ny-kjoring.sql`, `js/render.test.js` og `js/storage.test.js`.

## 1.30.0 – 2026-12-14

Varsler på telefonen, versjon 1. Brukeren sa ja til planen: «De voksne får varsel når barnet sender inn, og testvarselet går til din egen telefon.» Varslene går som Web Push, uten en egen app og uten pakker. **Databasen er 1.30.0. Kjør `supabase/schema.sql` etter at appen er publisert.** Varslene virker først når nøklene er laget, funksjonen `send-push` er lagt ut og `vapidPublicKey` står i `js/config.js`. Se README under «Varsler på telefonen».

- **Appen.**
  - Mer → Varsler har «Slå på varsler på denne telefonen». Når varsler er på, står «Send testvarsel» og «Slå av på denne telefonen» der. Ellers forklarer siden hvorfor knappen mangler: ikke satt opp ennå, iPhone utenfor Hjem-skjermen, en nettleser uten varsler, eller at telefonen har sagt nei.
  - Raden i menyen sier for eksempel «På for denne telefonen» eller «Av på denne telefonen».
  - Påminnelsen har sitt eget kort, «Påminnelse», med «Påminnelsen sendes ikke ennå» og knappen «Lagre påminnelsen». Beskjeden etter lagring er «Påminnelsen er lagret.».
  - Barnet ser «Du får ingen varsler ennå. Tiden du velger, brukes når de kommer.» ved påminnelsen.
  - Etter at barnet har sendt inn uken, sendt et anbud eller svart på et motbud, ber appen Supabase sende varslene. En feil der stopper ikke det barnet gjorde.
  - Logg ut slår av varsler på telefonen. Et abonnement fra en annen konto eller med en gammel nøkkel slås av ved oppstart.
  - Et trykk på et varsel åpner Godkjenn i riktig familie, også når appen er lukket.
  - «Hva appen lagrer» nevner adressen for varsler.
  - `js/config.js` har `vapidPublicKey`, tom til nøklene er laget.
- **Service worker.** `sw.js` viser varslene (`push`) og åpner appen når et varsel trykkes (`notificationclick`). Cache `kryssav-v52` og `?v=52`.
- **Sendefunksjonen.** `supabase/functions/send-push/` er en Edge Function hos Supabase. Den krever en innlogget bruker, tar ingen data fra appen, henter køen med service-nøkkelen, krypterer hvert varsel (RFC 8291) og signerer med VAPID (RFC 8292). Telefoner som er borte, slettes. Loggen har bare antall og statuskoder.
- **Nøklene.** `node scripts/vapid-keys.mjs` lager nøkkelparet. Den private nøkkelen skal bare inn i Supabase → Edge Functions → Secrets.
- **Databasen (1.30.0).**
  - Nye tabeller: `push_subscriptions` (telefonene, med adresse og nøkler) og `push_outbox` (køen). En innlogget bruker ser bare adressen og datoen for sine egne telefoner, aldri nøklene, og skriver ingenting direkte.
  - Nye funksjoner: `save_push_subscription`, `forget_push_subscription` og `push_test` for den som er logget inn, `push_take` og `push_forget` bare for service-nøkkelen, og de interne `queue_parent_push` og `push_kr`.
  - `child_action` legger et varsel i kø til de voksne ved `submit_week`, `propose_mission` og `answer_offer`, bare når en voksen i familien har slått på varsler.
  - Hver konto kan ha 10 telefoner. Testvarsel høyst én gang i minuttet. Varsler eldre enn et døgn slettes, og telefonene til en konto som har vært uten familie i et døgn.
- **Personvern.** Erklæringen nevner adressen for varsler, at Apple, Google, Mozilla eller Microsoft leverer varslene kryptert, og når adressen slettes.
- **Rekkefølgen.** Publiser appen først, og kjør så `schema.sql`. 1.30.0 av appen virker med databasen 1.29.0, men viser en gul stripe, og «Slå på varsler» sier at databasen ikke er oppdatert. Uten `vapidPublicKey` står det «Varsler er ikke satt opp for denne appen ennå», og appen kaller ikke funksjonen.
- **Ikke med ennå.** Barna får ingen varsler (versjon 2), og påminnelsen sendes ikke (versjon 3).
- **Satt opp for kryssav.no samme dag.** Databasen er oppgradert til 1.30.0, `send-push` er lagt ut hos Supabase, nøklene ligger i Supabase, og den offentlige nøkkelen står i `vapidPublicKey` i `js/config.js`. Telefonene henter `config.js` fra nettet først, så det trengs ingen ny versjon eller cache.
- Testene: `scripts/push.test.mjs` (kryptering mot RFC 8291, VAPID, svarene fra funksjonen og loggen), `supabase/test/17-varsler-pa-telefonen.sql` (tilgang, kø, tekster og rydding), nye sjekker i `01-tilgang.sql`, `99-etter-ny-kjoring.sql`, `scripts/sw.test.mjs`, `js/logic.test.js`, `js/render.test.js` og `js/storage.test.js`.

## 1.29.0 – 2026-12-14

ntfy er fjernet. Brukeren sa «ntfy kan fjernes, ingen kommer til å benytte det» og «du kan fjerne ntfy nå da ingen har tatt det i bruk». Appen sender ingen varsler før varsler på telefonen (Web Push, «Slå på varsler») er på plass. **Databasen er 1.29.0. Kjør `supabase/schema.sql` etter at appen er publisert.**

- **Appen.**
  - `js/notify.js` er borte. Appen sender ingenting når en uke sendes inn eller godkjennes, et anbud sendes eller besvares, eller oppgaver sendes tilbake.
  - Mer → Varsler har ikke lenger stegene, emnene eller «Send testvarsel». Siden sier «Appen sender ingen varsler nå. Tidene under brukes når varsler på telefonen er på plass.», i vanlig tekst, ikke rødt. Raden i menyen sier «Ingen varsler nå».
  - Barneskjemaet har ikke emne. Overskriften er «Påminnelse», og feltet under heter «Dag og tid».
  - Barnet ser «Appen sender ingen varsler nå. Tiden du velger, brukes når de kommer.» ved påminnelsen under Meg → Innstillinger.
  - Tidene for påminnelsen lagres som før, for familien og for hvert barn. Reglene (`reminderPlan` og `payerReminders`) blir stående, men gir ikke emner.
  - Den gule stripen om pg_net er borte. Stripen om påminnelsesjobben sier nå at uker som er over, ikke lukkes før den kjører igjen eller barnet åpner appen.
  - CSP-en slipper ikke lenger til `https://ntfy.sh`.
- **Personvern.** Erklæringen nevner ikke lenger ntfy.sh eller emnene. «Sist endret 14. desember 2026».
- **Påminnelsesjobben.** `scripts/remind.mjs` sender ingenting og leser ingen tabeller. Den kaller `maintain_periods`, `purge_deleted_families` og `reminder_ran`, så uker som er over, stenges og slettede familier slettes for godt, også når ingen åpner appen. Workeren i Cloudflare starter den som før. Valget `test` i `reminder.yml` brukes ikke, men blir stående fordi workeren sender det. Workeren trenger ingen endring.
- **Databasen (1.29.0).**
  - Kolonnene `adults.ntfy_topic`, `children.ntfy_topic`, `families.ntfy_nils`, `families.ntfy_mor`, `settings.ntfy_nils`, `settings.ntfy_mor`, `settings.ntfy_fugl` og `schema_version.notify` slettes. En sjekk i produksjon viste at ingen familie hadde fylt inn et emne, så ingen data går tapt.
  - Funksjonene `send_ntfy`, `notify_adults`, `format_kr`, `format_range` og `notify_parent_removed` slettes, med triggeren på `allowed_emails`. `child_action`, `redeem_code`, `delete_family` og `restore_family` sender ingenting.
  - pg_net blir stående hvis den er slått på, men brukes ikke.
  - `reminder_log`, `pay_reminders` og tilgangen til service-nøkkelen blir stående til varsler på telefonen kommer.
- **Rekkefølgen.** Publiser appen først, og kjør så `schema.sql`. 1.29.0 av appen virker med databasen 1.25.0, men viser en gul stripe til `schema.sql` er kjørt. En eldre app som fortsatt er åpen etter at `schema.sql` er kjørt, kan ikke lagre et nytt barn eller en ny voksen før siden er lastet på nytt.
- `docs/diagnose.sql` leser ikke lenger emnene eller `notify`.
- Testene sjekker at ingenting sendes, at kolonnene og funksjonene er borte, at Varsler-siden og barneskjemaet ikke nevner ntfy, og at jobben bare kaller de tre funksjonene.
- Cache `kryssav-v51` og `?v=51`.

## 1.28.1 – 2026-12-13

Punkt 14–16, de siste små punktene i gjennomgangen av voksenvisningen. Brukeren sa ja. Databasen er uendret (1.25.0).

- **Hverdagsplikter.** Er listen tom, står det «Ingen hverdagsplikter ennå. Det er små ting uten lønn, som å re opp sengen.». Feltet har etiketten «Ny hverdagsplikt» over seg.
- **De voksne under Familien.**
  - «Fjern» står på linjen med navnet til den voksne, ikke under feltet midt i skjemaet.
  - «Ny voksen» har sin egen knapp, «Legg til». Den lagrer familien med den nye voksne med en gang. Uten navn sier feltet «Skriv navnet på den nye voksne.», og ingenting lagres.
  - Enter i et annet felt lagrer familien som før.
- **E-postskjemaet under Konto og personvern.** Feltene har etikettene «E-post», «Navn (valgfritt)» og «Rolle». «Hvilket barn?» kommer frem bare når rollen er Barn.
- Testene dekker linjen for en tom liste, etikettene, «Fjern» ved navnet, at «Legg til» ikke er en submit-knapp, og at «Hvilket barn?» er skjult for Forelder.
- Cache `kryssav-v50` og `?v=50`.

## 1.28.0 – 2026-12-13

Punkt 6–9 i gjennomgangen av voksenvisningen. Brukeren sa «start med de neste punktene også». Databasen er uendret (1.25.0).

- **Penger sier hvert tall én gang.**
  - Barnekortet viser ikke «til gode» under Penger, fordi lommeboken rett under viser det.
  - Under «Tjent» står ikke uken eller måneden når tallet er det samme som totalt. Er alt tjent denne uken, står bare «totalt». Det gjelder også barnets «Se mer».
  - «Marker som betalt» står bare under Godkjenn → Å betale. En ubetalt utbetaling under Penger har «Betal under Godkjenn», som går rett dit og setter fokus på «Å betale».
- **Oppgaveskjemaet er kortere.** «Flere valg» er lukket. Linjen under sier hva som er valgt der, for eksempel «Valgt: forklaring og bilde», eller hva som ligger der når ingenting er valgt. «Slett oppgaven» og «Slett plikten» er en liten rød lenke under Lagre, ikke en like stor knapp.
- **Barneskjemaet ber ingen regne.**
  - Ukeplanen er «Første dag» og «Siste dag» i en uke barnet er hos dere, og «Hvor ofte kommer en ny uke?»: hver uke, annenhver uke, hver tredje uke eller hver fjerde uke. Har barnet en annen lengde fra før, står den som et eget valg.
  - Under feltene står hvordan uken blir, for eksempel «Uken går fra fredag til torsdag, 7 dager. Neste uke hos dere starter fredag 25. desember 2026.».
  - «Neste uke hos dere» regnes fra i dag. Ligger første dag frem i tid, står «Første uke starter …».
  - Flyttes første dag, flytter siste dag med. Er siste dag før første dag, eller er uken lengre enn tiden mellom to uker, står det med rødt, og Lagre sier ifra.
  - Barnets emne for ntfy står bak «Varsel på telefonen til …», med «Satt opp» eller «Ikke satt opp» på linjen.
  - «Flere valg» for bonusen har en linje som sier hva bonusen er, for eksempel «Bonus 50 kr når 3 oppgaver er godkjent», eller «Ingen bonus».
- **Uker er tydeligere.**
  - Linjen under datoene sier statusen med tall, for eksempel «Delvis · 2 godkjent, 5 ikke gjort · 150 kr». Beløpet er utbetalingen for uken, med bonus.
  - «Hvem betaler denne uken?» står nederst i uken, under oppgavene.
  - Beløpene brytes ikke lenger over to linjer («50 / kr»).
- Testene dekker lommeboken, «Betal under Godkjenn», «Flere valg» med linjen, slettelenken, barneskjemaet med teksten og feilene, og linjen for ukene.
- Cache `kryssav-v49` og `?v=49`.

## 1.27.0 – 2026-12-13

Andre del av punkt 3 i gjennomgangen av voksenvisningen. Brukeren sa «kjør på». Databasen er uendret (1.25.0).

- **Varsler er en veiledning i tre steg.** Emnene ligger ikke lenger under «Avansert».
  1. Installer ntfy, med en lenke til ntfy.sh.
  2. Lag et emne og abonner på det. Hver voksen har et felt med **Lag** og **Kopier**. Kopier legger emnet på utklippstavlen, så det kan limes inn i ntfy. Står det et emne fra før, spør appen før det lages et nytt, fordi telefonen da må abonnere på nytt.
  3. Send et testvarsel. Appen lagrer emnene først. Beskjeden står ved knappen, ikke øverst på siden.
  - Standard påminnelse og «Lagre varsler» står under stegene. Står ingen emner, sier siden «Ingen får varsler ennå. Følg de tre stegene under.».
  - Barnets emne under Barna har også Lag og Kopier.
- **Alle måter å legge til folk på står ett sted.** Under Konto og personvern står «Legg til en person» med valgene **E-post**, **Tall** og **Kode**. Bare skjemaet som er valgt, står åpent. «Tall» vises bare når innlogging uten e-post er på. Koden, invitasjonen eller tallet står under skjemaet det kom fra.
- **«Hvem er med»** viser kontoene med e-post og telefonene som kom inn med kode eller tall, i én liste. En voksen som kom inn med kode, står som «En voksen», ikke «Ukjent barn».
- Testene dekker de tre stegene, Lag og Kopier, beskjeden ved knappen, de tre valgene, at bare ett skjema står åpent, listen og at fritekst blir tekst i alle valgene.
- Cache `kryssav-v48` og `?v=48`.

## 1.26.0 – 2026-12-13

Mer er delt i fire korte sider. Dette er første del av punkt 3 i gjennomgangen av voksenvisningen, og brukeren sa ja til den. Databasen er uendret (1.25.0).

- **Mer er en meny.** Den har fire rader: Familien, Barna, Varsler og Konto og personvern. Under hvert navn står det viktigste fra siden, for eksempel «Mamma og Nils · 2 voksne», navnene på barna, «På for Nils» eller «Ingen får varsler ennå» i rødt.
- **Hver side har høyst én Lagre.** Familien har «Lagre familien», og Varsler har «Lagre varsler». Barna og Konto og personvern har ingen felles Lagre. Beskjeden etter lagring sier hva som er lagret, for eksempel «Familien er lagret.».
- **Tilbake.** Hver side starter med «Tilbake til Mer». Mer nederst gir også menyen. Etter et barn er lagret eller lukket, står Barna fortsatt åpen.
- **«Logg ut» står på menyen**, sammen med hvem som er innlogget, familievelgeren og «Legg appen på Hjem-skjerm». «Bli med i en annen familie med kode» og «Opprett en ny familie» står nederst på Konto og personvern.
- Med tastatur og skjermleser får overskriften på siden fokus, og Tilbake setter fokus på raden man kom fra.
- Beskjeden til en barnekonto uten barn sier nå «Mer → Konto og personvern», ikke «Mer → Kontoer».
- Testene dekker menyen, at hver side har høyst én Lagre, hva som står på hver side, prøvemodus og at fritekst blir tekst på alle sidene.
- Cache `kryssav-v47` og `?v=47`.

## 1.25.0 – 2026-12-13

To ønsker fra brukeren: summen barnet får under Oppgaver, og et kortere skjema under Ekstra. Databasen er 1.25.0. Kjør hele `supabase/schema.sql` på nytt i Supabase før appen publiseres.

- **«Når alt er gjort» under Oppgaver.** Under listen ser de voksne hva barnet får i en uke når alt er gjort og godkjent, for eksempel «420 kr» med «Oppgavene 370 kr + bonus 50 kr» under. Brukeren ba om dette.
  - Summen tar med hver gang av hver oppgave, egne og felles, og så mange fra hver valggruppe som barnet skal velge.
  - Bonusen er med når uken har nok oppgaver til å nå den. Ellers står det «Uten bonus. Den krever 10 oppgaver, og uken har 6.».
  - Har oppgavene i en valggruppe ulikt beløp, er summen et spenn, for eksempel «340–350 kr».
  - Med flere barn står det «Felles oppgaver er med.», fordi et søsken kan ta dem først.
  - Ekstra oppgaver og hverdagsplikter er ikke med.
- **«Hva er galt?» er borte fra skjemaet under Ekstra.** Skjemaet har nå tre felt: hva barnet vil fikse, hvordan, og prisen. Brukeren sa at feltet ikke er nødvendig. Hjelpeteksten er endret på samme måte.
  - Under Godkjenn og i varselet til de voksne står «Problemet» bare når et anbud har det, for eksempel et eldre anbud.
  - Databasen godtar et anbud uten problem (`missions.problem` kan være tomt, og `propose_mission` krever det ikke). Et eldre anbud beholder teksten.
  - Er databasen ikke oppdatert, får barnet beskjed om at `schema.sql` må kjøres på nytt, ikke «Skriv hva problemet er».
- Testene dekker summen, spennet, bonusen, felles oppgaver, skjemaet uten feltet, Godkjenn uten «Problemet» og databasen med og uten problem.
- Cache `kryssav-v46` og `?v=46`.

## 1.24.2 – 2026-12-13

KryssAv flytter til https://kryssav.no/ . Koden i appen er uendret. Denne versjonen har stegene og oppdaterer adressen i dokumentasjonen.

- **Appen ligger på https://kryssav.no/ .** Den gamle adressen https://nilsrle.github.io/kryssav/ sender videre dit. `www.kryssav.no` sender til `kryssav.no`.
- **Alle må logge inn på nytt, og ikonet på Hjem-skjerm må legges inn på nytt.** Nettleseren lagrer innloggingen per adresse. Barna trenger en ny kode fra en voksen. Varslene, påminnelsen og e-posten til hei@kryssav.no virker som før.
- **README har stegene under «Ny adresse».** Verifiser domenet hos GitHub, Supabase-adressene, DNS i Cloudflare, domenet under Settings → Pages, Google, test og telefonene.
- **Uten Cloudflare-proxy.** DNS står som «DNS only», så GitHub lager og fornyer sertifikatet, og en ny versjon kommer ut med en gang. Videreutviklingen er som før: pull request, merge, og GitHub Actions publiserer.
- **Ingen `CNAME`-fil.** Med publisering fra GitHub Actions lager GitHub ingen, og en som finnes, brukes ikke. Domenet står bare i innstillingene for Pages.
- Turnstile godtar allerede `kryssav.no` og `www.kryssav.no`. TXT-posten for å verifisere domenet hos GitHub finnes i Cloudflare.
- `CODE_REVIEW.md` (OPS-08 og SEC-09) har et tillegg: hva som er sjekket, hva som er gjort, og at CSP-en med hashen skal bli i `index.html` når proxyen slås på senere.
- Testet lokalt: en side med installert service worker følger et svar som sender videre til en ny adresse, både for forsiden og for personvernerklæringen.
- Ingen endring i databasen eller hurtigbufferen. Databasen er fortsatt 1.22.0, og cachen heter fortsatt `kryssav-v45`.

## 1.24.1 – 2026-12-13

Godkjenn er enklere når barnet har sendt et anbud (punkt 2 fra designgjennomgangen av de voksnes sider). Databasen er uendret (1.22.0).

- **Uken står først.** Rekkefølgen er nå: ukene som venter, anbudene, «Å betale», og til slutt motbud som venter og godkjente oppdrag. Før fylte ett anbud hele første skjerm på en iPhone SE, så uken synes ikke.
- **Anbudet har tre knapper: Godkjenn, Motbud og Avslå.** «Godkjenn 60 kr» står på en hel linje, og Motbud og Avslå ved siden av hverandre under.
  - Feltene vises først når du trykker Motbud eller Avslå. Motbud har beløpet og en beskjed som kan stå tom. Avslå har bare beskjeden, som må være med.
  - Avbryt lukker feltene. Kan svaret ikke sendes, for eksempel uten beløp, blir det du skrev, stående.
  - Knappene er lyse. «Godkjenn 3 · 250 kr» for uken er hovedknappen.
- **«Send tilbake» er en grå knapp.** Før var den rød tekst med en pil, og den så ut som en feilmelding. Knappen som sender, er fortsatt rød.
- **«Åpne Vipps» er hovedknappen under «Å betale».** Den står først på en hel linje. «Kopier beløp» og «Marker som betalt» står under.
- Testene dekker rekkefølgen, de tre knappene, feltene for Motbud og Avslå og hovedknappene.
- Cache `kryssav-v45` og `?v=45`.

## 1.24.0 – 2026-12-13

Oppgaver og Uker hos de voksne er ryddigere (punkt 1 fra designgjennomgangen av de voksnes sider). Databasen er uendret (1.22.0).

- **«Denne uken» står øverst under Uker.** Under Oppgaver står nå bare listen som kan endres. På nettbrett står «Denne uken» til venstre under Uker. Brukeren valgte dette.
- **Like kopier er én rad i oppgavelisten.** «Ta ut av oppvaskmaskin» står én gang, med «2 ganger i uken · 50 kr per gang» under navnet. Til høyre står 100 kr, det raden er verdt i uken. Brukeren valgte dette.
  - Skjemaet har feltet «Ganger per uke» (1 til 7) ved siden av «Kroner per gang». Det du lagrer, gjelder alle gangene.
  - Et høyere tall lager nye kopier rett etter den siste. De kommer med i den åpne uken.
  - Et lavere tall tar bort kopier, men appen spør først. En gang som ikke er påbegynt denne uken, går først, og så den siste. Det som er sendt inn, beholdes.
  - Et eget område eller en oppgave i en valggruppe kan bare være med én gang i uken.
  - «Lag en kopi» er borte. «Ganger per uke» gjør det samme.
  - «Slett oppgaven» sletter alle gangene, og appen sier hvor mange det er.
  - «Endre rekkefølge» flytter hele raden.
  - Hver gang er fortsatt en egen oppgave. Barnet ser én boks per gang, og hver gang godkjennes og betales for seg. Under Godkjenn, i «Denne uken» og i varsler står «(1/2)» som før.
  - To ulike oppgaver med samme navn, for eksempel med ulikt beløp, står på hver sin rad med «(1/2)» og «(2/2)», så de kan skilles.
- **Skjemaet åpner øverst.** Før åpnet det midt i skjemaet når raden stod langt nede i listen.
- Testene dekker radene, «Ganger per uke», flere og færre ganger, sletting, flytting og «Denne uken» under Uker.
- Cache `kryssav-v44` og `?v=44`.

## 1.23.5 – 2026-12-13

Små rettelser fra designgjennomgangen av de voksnes sider (punkt 4, 5, 10, 12 og 13). Databasen er uendret (1.22.0).

- **Fanene nederst har ikoner.** Oppgaver, Godkjenn, Penger, Uker og Mer har et ikon over ordet, som barnets faner. Ordene deles ikke lenger, heller ikke på en iPhone SE («Oppga-ver» og «God-kjenn» før). Der er ordene 12 px, ellers 13 px. Tallet på Godkjenn står som et merke på ikonet. Skjermleseren sier fortsatt «Godkjenn 2». Med 200 % tekst brytes ordene som før.
- **Fanene står fast nederst.** Før fulgte de innholdet og stod midt på skjermen når siden var kort, for eksempel under Godkjenn når ingenting venter. Nå står de nederst på alle sidene, som hos barnet. Et felt eller en knapp som får fokus, rulles fri av fanene.
- **Beskjeden blir ikke med til neste fane.** «Godkjent. Nils betaler 250 kr.» stod øverst på Penger, Uker og Mer. Nå fjernes den når du bytter fane. I forhåndsvisningen av barnets side står «Forhåndsvisning. Ingenting lagres.» fortsatt øverst. Meg sier det ikke en gang til.
- **Liten tekst er 14 px.** Undertekst (`--text-xs`) var 13 px, for eksempel «Forelder», linjene i barnekortene, statusene i uken, linjene under oppgavene på Godkjenn, utbetalingene og personvernteksten. Forklaringene bak «?», «Tjent» og takken var 13,8 px. Barnets sider er som før (16 px).
- **Større trykkflater.** Disse er nå minst 44 px høye: «Legg appen på Hjem-skjerm» (23 px før), «Hva appen lagrer» og ukene under Uker (35 px), «Send tilbake», «Avansert» og «Flere valg» (41–43 px), og lenken «Les hele personvernerklæringen» (17 px).
- **Ny oppgave.** Feltet heter «Ny oppgave», ikke «Ny oppgave for Fugl», så teksten får plass. Når det er trangt, får navnet hele linjen, og beløpet og «Legg til» står sammen under. På en iPhone SE var feltet 27 px bredt.
- **«Endre rekkefølge» står på én linje.** Forklaringen ved siden av brytes i stedet.
- **Lange ord i oppgavelisten.** «oppvaskmaskin» ble kuttet på en iPhone SE. Under 360 px bredde er blyanten borte, og ordet står helt. Hele raden er fortsatt knappen.
- Testene dekker fanene med ikoner, tallet på Godkjenn, feltet for ny oppgave, lenken og forhåndsvisningen.
- Cache `kryssav-v43` og `?v=43`.

## 1.23.4 – 2026-12-13

Radene i barnets oppgaveliste er enklere å lese. Databasen er uendret (1.22.0).

- **Samme oppgave to ganger er én rad.** «Ta ut av oppvaskmaskin» og «Brett klær» står på én rad hver, med én boks per gang over hverandre og «50 kr per gang · 0 av 2 ganger». Standardlisten har fem rader i stedet for sju. Brukeren valgte denne løsningen (B).
  - Hver boks er fortsatt sin egen oppgave. Den hukes av, godkjennes og betales for seg, og «2 av 7 gjort» teller hver gang. Reglene er de samme.
  - Raden blir grønn når alle gangene er huket av. Åpnes raden, gjelder punktene den neste gangen som ikke er gjort, med «2. gang» over.
  - Bare like kopier slås sammen: samme navn, beløp, punkter, forklaring og status. En kopi som står alene, har «1. gang av 2» under navnet. Barnet ser ikke lenger «(1/2)». Foreldrene ser «(1/2)» som før.
  - «Endre rekkefølge» flytter hele raden. Kopier som stod hver for seg, havner sammen.
- **«0 av 2 punkter» er borte.** «1 av 2 punkter» står først når barnet har huket av noen av punktene, men ikke alle.
- **Punktene har en boks.** Punktene i en åpnet oppgave har en tom boks til venstre, lik boksen på raden, og haken står i boksen.
- **Navnet deles ikke midt i et ord.** «oppvaskmaskin» står på én linje, også på en iPhone SE: mellomrommene i raden er 2 px mindre, og ikonet er 32 px under 360 px bredde og skjult mens rekkefølgen endres. «0 av 2 ganger» og de andre delene under navnet brytes ikke midt i.
- **«Venter», «Godkjent» og «Ikke gjort» står under navnet**, ikke til høyre, så navnet får hele bredden. Under Venter og Ikke gjort bruker navnene 1–2 linjer på en iPhone SE, mot 3–4 før.
- Testene dekker sammenslåingen, flyttingen av en hel rad, punktene og boksene.
- Cache `kryssav-v42` og `?v=42`.

## 1.23.3 – 2026-12-13

Fanen Ekstra viser svarene og forslagene først, og skjemaet er kortere. Databasen er uendret (1.22.0).

- **Forslagene først.** En ny pris å svare på står øverst, så knappen **Foreslå noe nytt**, og så «Dine ekstra oppgaver». Før stod hele skjemaet mellom svarene og forslagene. På en iPhone SE starter listen 258 px fra toppen.
- **Skjemaet åpnes med knappen.** Fokus går til «Hva vil du fikse?». **Avbryt** lukker skjemaet og glemmer teksten, og fokus går tilbake til knappen. Et forslag som er sendt, og fanebytte, lukker det.
- **Før det første forslaget** står skjemaet åpent med de tre eksemplene, som før, men uten Avbryt.
- **Kortere skjema.** «Hva er galt?» og «Hvordan vil du fikse det?» har to linjer, ikke tre. Eksemplene og innledningen står bare før det første forslaget.
- **Begge feltene er fortsatt påkrevd.** Databasen krever både problemet og løsningen, og regelen er at barnet ser et problem og finner en løsning. Derfor ble ikke «Hvordan vil du fikse det?» valgfritt.
- Skrev barnet noe som ikke kom frem, eller mangler et felt, står skjemaet åpent med teksten i, som før.
- Testene dekker knappen, skjemaet som åpnes, Avbryt, eksemplene og fem forslag som venter.
- Cache `kryssav-v41` og `?v=41`.

## 1.23.2 – 2026-12-13

Kortere vei til første oppgave, og færre tall om penger for barnet. Databasen er uendret (1.22.0).

- **Oppgaver:**
  - Uken står på én linje under hilsenen, for eksempel «Siste dag lørdag, om 6 dager». Før stod «Du er hos Mamma og Nils denne uken» og datoene over to–fire linjer.
  - Er barnet med i flere familier, står hjemmet foran: «Hos Mamma og Nils · siste dag lørdag, om 6 dager». Er barnet ikke hos hjemmet, står banneret som før.
  - «150 av 370 kr» og «2 av 7 gjort» står på samme linje.
  - «Endre rekkefølge» står under oppgavene, ikke ved kronebeløpet.
  - Første oppgave starter 166 px fra toppen på en iPhone SE, mot 270 px før.
- **Meg:**
  - Lommeboken viser «Til gode» stort, med reiret ved siden av, og «80 kr venter på godkjenning.» når noe venter.
  - Utbetalt hittil, tjent denne uken, i måneden og totalt, og hva reiret betyr, ligger bak **Se mer**. Knappen blir «Se mindre» når den er åpen, og står åpen når siden tegnes på nytt.
  - Reiret har ikke lenger sitt eget kort.
  - Meg er 894 px høy på en iPhone 13, mot 1 178 px i 1.23.0.
- Forelderen ser hele lommeboken under Penger som før.
- Stolpen for fremdriften har ikke lenger en tom glipe over seg.
- Testene dekker linjen for uken, plasseringen av «Endre rekkefølge» og barnets lommebok.
- Cache `kryssav-v40` og `?v=40`.

## 1.23.1 – 2026-12-13

Små rettelser fra designgjennomgangen av barnets visning. Databasen er uendret (1.22.0).

- **Beskjeden står ved knappen.** «Påminnelsen er lagret.» og «Du bruker foreldrenes tid.» står nå under knappen i «Påminn meg», nederst under Innstillinger. En feil står samme sted. Før stod beskjeden øverst på siden, og barnet så den ikke uten å bla opp. Andre beskjeder står øverst som før.
- **«?» er 44 × 44 px**, ikke 40 × 40, så den er like lett å treffe som resten.
- **Ingen tekst under 14 px for barnet.** «denne uken», «i desember» og «totalt» i lommeboken og merket «Neste» var 12,5 px og er nå 14 px. Det gjelder også lommeboken under Penger. På en iPhone SE brytes «denne uken» over to linjer, mellom ordene.
- **«Sendt!» gjør hele skjermen mørkere**, også fanene nederst. Før lå fanene lyse over den mørke bakgrunnen.
- Testene sjekker at beskjeden står ved knappen, og øverst ellers.
- Cache `kryssav-v39` og `?v=39`.

## 1.23.0 – 2026-12-13

Barnets visning er enklere og roligere, etter en designgjennomgang av appen som innlogget barn. Databasen er uendret (1.22.0).

- **Send inn-knappen dytter ikke på midt i uken.**
  - Før noe er huket av, er det ingen knapp. Før 1.23.0 lå en grå knapp med «Huk av det du har gjort» fast nederst.
  - Midt i uken er knappen lys og ligger nederst i listen, for eksempel «Send inn 2 av 7 · 80 kr» og «5 oppgaver blir stengt og gir 0 kr».
  - Når alt er huket av, eller det er siste dag i uken, blir den den mørke hovedknappen som ligger fast over fanene. Før 1.23.0 tok knappen og fanene en tredjedel av skjermen på en iPhone SE hele uken.
  - «Slik virker uken» ligger nå nederst under Oppgaver, ikke på Meg.
- **Meg viser fuglen, pengene og sparemålet.**
  - Påminnelsen, familievelgeren, «Legg appen på Hjem-skjerm», «Dette vet appen om meg», hvem som er innlogget og «Logg ut» ligger under **Innstillinger** nederst. Den er lukket til barnet åpner den, og står åpen etter for eksempel «Lagre påminnelse».
  - Det som gjelder streaken denne uken, står ved fuglen.
  - Meg er rundt 1 180 px høy på en iPhone 13 med Innstillinger lukket, mot rundt 1 610 px før.
- **Fanen Oppdrag heter Ekstra for barnet.**
  - Barnet ser «ekstra oppgave» i stedet for «arbeidsoppgave»: «Foreslå en ekstra oppgave», «Dine ekstra oppgaver», «Din ekstra oppgave» i listen, og i varslene til barnet («Du fikk ja til den ekstra oppgaven»).
  - «Ekstra oppgaver» får ikke plass i fanen på en iPhone SE (127 px tekst i 92 px), så fanen heter «Ekstra».
  - Foreldrene ser fortsatt «oppdrag», «anbud» og «motbud».
- **Barnets faner har ikoner.** Oppgaver, Ekstra og Meg har et enkelt ikon over navnet. Ikonene er skjult for skjermlesere.
- Testene dekker:
  - knappen før noe er huket av, midt i uken og når uken er klar;
  - Meg med Innstillinger lukket og åpen;
  - navnet på fanen og ordene barnet ser.
- Cache `kryssav-v38` og `?v=38`.

## 1.22.0 – 2026-12-13

To nye måter å få folk inn i familien på. Databasen er 1.22.0: kjør hele `supabase/schema.sql` i SQL Editor. Rekkefølgen er fri.

- **Del invitasjonen.** KryssAv sender ingen e-post når en forelder legger inn en adresse under Mer → Konto og personvern. Rett etter «Legg til» kommer det nå en boks:
  - Den sier «Ola er lagt inn som forelder» og at KryssAv ikke sender e-post.
  - **Del invitasjonen** åpner delingsmenyen på telefonen (SMS, Messenger, e-post og så videre). Knappen vises bare når telefonen eller nettleseren har en delingsmeny.
  - **Kopier teksten** kopierer teksten med lenken.
  - **Send på e-post** åpner e-postappen med emne og tekst.
  - Teksten sier hvem som er lagt inn, i hvilken familie, hva de skal trykke («Jeg er voksen», eller for et barn «Jeg er barn» og «Jeg har egen e-post»), hvilken e-post de skal logge inn med, og at de trykker «Bli med». Lenken til appen følger med.
  - Hver e-post i listen har også **Del**, unntatt din egen.
  - Ingenting lagres.
- **Koble til telefonen til et barn med et tall.** Barnet trykker **Jeg er barn** og **Vis et tall**. Telefonen logger inn uten e-post og viser et tall med seks sifre, i to grupper («048 213»). Tallet gjelder i 10 minutter.
  - En forelder skriver tallet under Mer → Konto og personvern → «Koble til telefonen til et barn» og velger barnet.
  - Telefonen viser «Kari vil koble telefonen til Familien Berg som Mia» med **Ja, det stemmer** og **Nei**. Med ja er telefonen med, og forelderen ser «Telefonen til Mia er koblet til».
  - Med nei får telefonen et nytt tall, og familien som skrev tallet, får ikke telefonen. Ja-steget er med for barnas sikkerhet. Seks sifre kan gjettes, men en fremmed familie som gjetter riktig, kommer ikke inn uten at noen trykker ja på telefonen.
  - Telefonen spør hvert tredje sekund om tallet er skrevet inn, og husker tallet om appen starter på nytt (`kryssav-paring`). «Nytt tall» gir et nytt, og et tall som er gått ut, gir «Tallet virker ikke lenger».
  - Koden fra en voksen virker som før, under «Har du fått en kode?».
- **Databasen:**
  - Tabellen `pairings`: én rad per telefon, bare hashen av tallet, RLS uten regler.
  - Fire funksjoner: `start_pairing`, `pairing_status`, `offer_pairing` og `confirm_pairing`.
  - Feil tall telles i `code_attempts` sammen med feil koder: 10 per konto i timen og 300 til sammen på 10 minutter.
  - Bare en konto uten bekreftet e-post får et tall, og bare en forelder kan skrive det inn, for et barn i sin egen familie.
  - En annen familie kan ikke ta et tall som er skrevet inn. `delete_family` sletter tallene for familien.
  - Nye databasetester i `supabase/test/16-paringstall.sql`.
- En telefon uten e-post som ikke er med i en familie, får ikke lenger feilen «Skriv inn koden du har fått av en voksen» på velkomsten. Den viser tallet eller «Vis et tall».
- Personvernerklæringen og «Hva appen lagrer» sier hva som lagres om tallet, og at en delt invitasjon går gjennom appen forelderen velger.
- Testene dekker:
  - teksten i invitasjonen, «Del» og boksen med og uten delingsmeny, og `mailto:`;
  - skjermene for tallet og skjemaet under Mer, og fritekst som blir tekst;
  - `readPairing`.
- Sjekket i Chromium på telefonstørrelse med falsk Supabase og Turnstile:
  - barnets steg, tallet, omstart, tall som er gått ut, nytt tall, «Nei» med nytt tall, og «Ja» som åpner familien;
  - hos forelderen: «Legg til» med boksen, «Kopier teksten», «Send på e-post», delingsmenyen, feil tall, riktig tall og listen som viser telefonen;
  - ingen brudd på CSP-en og ingen feil i konsollen.
- Cachen heter `kryssav-v37`, og filene har `?v=37`. Hashen for importkartet i CSP-en er ny. `DB_VERSION` er 1.22.0, så foreldre med en eldre database får en gul stripe.

## 1.21.0 – 2026-12-13

Ny innlogging, i steg. Databasen er uendret (1.20.0).

- **Forsiden spør om du er voksen eller barn.** Før lå e-postfeltet langt ned, og veien for barn lå under bretten på en telefon. Nå har forsiden en mindre logo, én setning og to store valg: **Jeg er voksen** («Logg inn, eller start en ny familie») og **Jeg er barn** («Koble telefonen til familien din»). Begge synes uten å bla på en vanlig telefon. «Hva er KryssAv?» åpner forklaringen. I Safari på iPhone står «Legg appen på Hjem-skjerm» over valgene.
- **De voksne logger inn uten passord, med eller uten Gmail.** **Fortsett med Google** står øverst. Under «eller med e-post» står feltet og **Send meg en kode**, med teksten «Du trenger ikke passord, og det virker med alle e-postadresser». Eksempelet er `navn@eksempel.no`, ikke en Gmail-adresse. Enter sender koden. Fra hjemskjermen på iPhone står e-posten først, fordi Google der kan åpne Safari. «Ny i KryssAv?» sier at nye voksne logger inn på samme måte og starter en familie etterpå.
- **Koden fra e-posten har sitt eget steg.** **Sjekk e-posten** viser adressen koden gikk til. Feltet får fokus, og limes koden inn eller fyller telefonen den inn, logger appen inn med en gang. **Send ny kode** er grå med nedtelling i 60 sekunder. «Bruk en annen e-post» går tilbake. Steget sier hvor man ser etter e-posten, og at lenken bare virker i nettleseren den åpnes i. Den gamle beskjeden «Ikke åpne lenken i en annen fane» er borte.
- **Steget med koden overlever en omstart.** Appen på hjemskjermen starter ofte på nytt når man har vært i e-posten. Telefonen husker derfor e-postadressen og tidspunktet i en time (`kryssav-innlogging`), og fjerner dem ved innlogging og utlogging. Personvernerklæringen sier det.
- **Barnet** trykker «Jeg er barn» og skriver koden fra en voksen. «Jeg har egen e-post» går til innloggingen for voksne. Koden som lages under Mer, sier nå «trykk «Jeg er barn»» i stedet for «Har du fått en kode av en voksen?».
- **Velkomst i stedet for «Ikke med ennå».** Den som logger inn uten å være med i en familie, ser **Velkommen til KryssAv** uten feilmelding:
  - invitasjonene står først;
  - er nye familier slått på (`open_families`), kommer **Start en ny familie** før **Bli med i en familie**, og med en invitasjon ligger skjemaet lukket;
  - «Bli med i en familie» sier hvilken e-post en voksen må legge inn, og har **Se etter invitasjon** og «Har du fått en kode?»;
  - er nye familier av, står det «Det er ikke åpnet for nye familier ennå»;
  - en telefon som logget inn med kode, ser **Nesten inne** og feltet for koden.
- Feil og beskjeder står i steget, rett under overskriften. Hvert steg har «‹ Tilbake», og overskriften får fokus når steget byttes.
- Eieren har bestemt at alle skal kunne starte en familie. Appen viser «Start en ny familie» når `open_families` er på. Koden endrer ikke bryteren, men den ble slått på i produksjonen 13. desember 2026 med `update public.app_settings set open_families = true;`. Grensene fra 1.10.0 gjelder: bekreftet e-post, høyst 3 familier per konto og 30 nye familier i timen til sammen.
- Nye tester for hvert steg, rekkefølgen på iPhone, velkomsten med og uten nye familier, `readPendingLogin` og `resendWait`. Sjekket i Chromium på telefonstørrelse med falsk Supabase og Turnstile: alle stegene, omstart på kodesteget, innlimt kode, ingen sending tast for tast, riktig kode til velkomsten, utlogging tilbake til forsiden og ingen brudd på CSP-en.
- Cachen heter `kryssav-v36`, og filene har `?v=36`. Hashen for importkartet i CSP-en er ny.

## 1.20.4 – 2026-12-13

Bare dokumentasjon. Appens filer, cachen (`kryssav-v35`) og databasen (1.20.0) er uendret.

- **E-posten viser koden (AUTH-03).** Innloggingssiden ber om koden fra e-posten, men Supabase sendte standardmalen på engelsk med bare en lenke. Malene «Magic Link» og «Confirm signup» er byttet ut i Supabase. De er på norsk, er lette å forstå for barn og har koden stort og i emnet. Lenken står liten nederst.
- README har et nytt avsnitt, «E-postmalene», med emne og HTML for begge malene. AGENTS.md, `docs/arkitektur.md` og `CODE_REVIEW.md` sier at malene må vise `{{ .Token }}`.

## 1.20.3 – 2026-12-13

- **Lenken i e-posten fører til appen (AUTH-02).**
  - Før førte lenken til https://nilsrle.github.io/ uten `/kryssav/`, og GitHub viste 404.
  - `signInWithOtp` sa ikke hvor lenken skulle føre. Supabase brukte da adressen nettleseren oppga, og mot en annen side oppgir nettleseren bare domenet. Supabase godtok det fordi domenet er det samme som i Site URL.
  - Nå sender appen `emailRedirectTo: redirectUrl()`, det vil si adressen appen ligger på, slik Google-innloggingen alltid har gjort. Det gjelder også etter flyttingen til kryssav.no.
  - Lenken virker bare i samme nettleser som ba om koden. På iPhone åpner den Safari, ikke appen på Hjem-skjerm. Der er koden fra e-posten fortsatt det som virker.
  - Innloggingen gikk gjennom også før. Det var bare siden lenken sendte til, som manglet.
- Sjekket i Chromium med appen under `/kryssav/`: «Send kode» ber om lenke til `/kryssav/`, med CAPTCHA-token og PKCE, og uten brudd på CSP-en.
- Cachen heter `kryssav-v35`, og filene har `?v=35`. Hashen for importkartet i CSP-en er ny. Databasen er uendret (1.20.0).

## 1.20.2 – 2026-12-12

Ny kodegjennomgang av 1.20.1 med vekt på sikkerhet, drift og kodekvalitet i `CODE_REVIEW.md`. Den forrige (1.19.0, ytelse) ligger i git-historikken (`git show 3c4ffa9:CODE_REVIEW.md`). Ingen funn var kritiske. Denne versjonen retter de to første tiltakene.

- **Sikkerhetsregler i siden (SEC-09).** `index.html` har en Content Security Policy:
  - Nettleseren laster bare appens egne filer.
  - Den snakker bare med Supabase-prosjektet, ntfy.sh og Turnstile.
  - Den kjører ingen skript eller stil som står i selve HTML-en. Importkartet slippes til med en hash.
  - Feltet for kroner ved «Legg til» har fått en klasse i stedet for `style=""`.
  - `personvern.html` har en regel uten skript.
  - Svarhodene (HSTS, `nosniff`, `frame-ancestors`) kommer når appen flytter til kryssav.no med Cloudflare foran.
- **Appen starter ikke inne i en annen side (SEC-14).** Den viser bare en lenke som åpner den i en egen fane. Ingen kan legge den i en usynlig ramme og lure en forelder til å trykke «Godkjenn».
- **Alle actions er festet til en commit (CI-03).**
  - `upload-pages-artifact` og `deploy-pages` var festet til en tag som kunne flyttes.
  - `.github/dependabot.yml` foreslår nye versjoner hver mandag i én pull request.
- Nye tester i `scripts/csp.test.mjs`:
  - Hashen passer importkartet, og testen skriver den nye når `?v=` endres.
  - CSP-en står først og slipper til Supabase-adressen fra `config.js`.
  - Ingen side eller modul har `style=""`, `onclick=""` eller skript i HTML-en.
  - Alle actions har SHA og versjonskommentar.
- I `js/render.test.js` er det en ny test for siden som vises i en ramme.
- Sjekket i Chromium:
  - Innloggingen med kode og alle fanene for forelderen gir ingen brudd.
  - En fremmed adresse, et fremmed bilde, skript i siden og `style=""` stoppes.
- **Ikke sjekket:** den ekte Turnstile-boksen. Prøv innlogging med kode på en telefon etter publisering.
- **Gjør selv i GitHub:** beskytt `main` og slå på Dependabot alerts (CI-02). Stegene står under «GitHub Pages» i README.
- Cachen heter `kryssav-v34`, og filene har `?v=34`. Databasen er uendret (1.20.0).

## 1.20.1 – 2026-12-12

KryssAv har fått domenet kryssav.no og adressen hei@kryssav.no. Skriptene i appen er uendret.

- **hei@kryssav.no er appens adresse.** Personvernerklæringen ber folk skrive dit, ikke til en privat adresse.
- **Innloggingskodene kan sendes fra hei@kryssav.no.** README har et nytt avsnitt, «E-post fra kryssav.no», med innstillingene for SMTP i Supabase og postene i DNS. Når SMTP er lagt inn, kommer e-postkoden frem til alle, ikke bare til Supabase-teamet (OPS-04).
- DNS for kryssav.no flyttes fra Netim til Cloudflare. MX og SPF er fra Netim, og DMARC gir bare rapporter (`p=none`) til den er strammet inn.
- Appen ligger fortsatt på https://nilsrle.github.io/kryssav/ . Flyttingen til kryssav.no kommer i en egen versjon.
- Ingen endring i databasen eller hurtigbufferen. Databasen er fortsatt 1.20.0, og cachen heter fortsatt `kryssav-v33`. Personvernerklæringen hentes fra nettet først, så den nye adressen vises med en gang.

## 1.20.0 – 2026-12-08

Rettet funnene fra kodegjennomgangen av 1.19.0, som handlet om ytelse (`CODE_REVIEW.md`, del 7). Gjennomgangen målte produksjonsdatabasen, bare med lesing, og en oppdiktet familie lokalt. Den forrige gjennomgangen ligger i git-historikken (`git show 79465de:CODE_REVIEW.md`).

- **Bildet til en oppgave kopieres ikke lenger inn i hver uke (PERF-07).** Bildet ligger bare på oppgaven i katalogen, og uken viser det derfra. Kopien i en gammel uke vises bare når oppgaven er slettet fra katalogen. `maintain_periods` og `child_action('pick')` lager uker uten bildet, og `schema.sql` tømmer kopiene som finnes. Med tre bilder per barn ville hver innlasting ellers vokst med rundt 45 MB i året.
- **En endring fra sanntid laster bare det den gjelder (PERF-08, punkt 1 og 2).** Før kjørte hver hendelse hele innloggingen på nytt, med 16–18 kall og all historikken. Nå leser appen bare radene hendelsen gjelder, med id. En sletting fjerner raden uten å lese noe. Medlemskapet, versjonen og telefonene med kode lastes ved innlogging, når appen kommer tilbake fra bakgrunnen og når dagen er ny. Har sanntid vært borte, lastes alle tabellene når den er tilbake. Det forelderen nettopp lagret, legges inn i radene appen har lest, så en annen hendelse ikke viser den gamle versjonen. Etter en handling hos barnet og en godkjenning leses bare tabellene den endrer. Nye funksjoner: `loadTables`, `refreshRows` og `applySaved` i `js/storage.js`, og `mergeWork` og `changeFromPayload` i `js/live.js`.
- **Tilgangsreglene i databasen sjekker tilgangen én gang per spørring (DB-01).** Nye funksjoner `member_families()`, `parent_families()` og `visible_children()` gir listene én gang, og reglene bruker `in (select …)`. `*_write` er delt i `insert`, `update` og `delete`, så lesing bare sjekker én regel. `members_read` bruker `(select auth.uid())`. Lokalt, med tre års historikk, tar den første siden med oppgaver 2,2 ms mot 14,5 ms, og opptellingen 0,7 ms mot 12,1 ms. Hvem som ser hva, er det samme. Tilgangstestene er uendret.
- **`claim_membership` skriver bare når noe er endret (DB-02).** Den slettede familien ryddes bare når det finnes en som er eldre enn sju dager. Ny indeks på `lower(email)` i `allowed_emails`.
- **Indekser på `child_id` (DB-03)** i `chore_instances`, `periods` (med `start_date`), `payouts` og `duty_checks`, og på `reminder_log.family_id`.
- **`reminder_log` er tatt ut av sanntid (RT-01).** Appen lyttet ikke på den.
- **Triggerfunksjonene kan ikke kalles direkte (DB-05).** `execute` er tatt fra `public`, `anon` og `authenticated`.
- **Lagringen ber bare om kolonnene den sjekker (PERF-12),** og rollen spørres bare når lagringen feiler, for å forklare feilen (PERF-06). Reglene i databasen stopper feil rolle uansett.
- **Appen regner ikke gjennom hele historikken ved hvert trykk (PERF-10).** `materialize` hopper over stengte uker med låste krav, og reglene for uker på rad og fanen Uker slår opp oppgavene i hver uke én gang (`indexInstances`). Formatene for beløp og datoer lages én gang. Det var mesteparten av tiden. Med tre års historikk tar `materialize` 0,9 ms mot 15,6 ms, og en tegning 0,7–2 ms mot 14–40 ms. Fanen Uker viser de siste 12 ukene og «Vis eldre uker». Penger viser alt som ikke er betalt, og de siste 12 som er betalt, med «Vis eldre utbetalinger».
- **Appen starter uten å vente på nettet (PERF-11, SEC-09 og PRIV-03).** Service workeren gir filer med `?v=` fra kopien, fordi innholdet bak en slik adresse aldri endres. Siden og `config.js` hentes fra nettet først, men kopien brukes hvis nettet ikke svarer innen tre sekunder. DM Sans ligger i `fonts/` med lisensen (OFL), og Supabase-biblioteket i `vendor/` med lisensene (MIT og 0BSD). Ingenting lastes lenger fra Google Fonts eller esm.sh, og personvernerklæringen sier det. `index.html` har `modulepreload` for modulene.
- **En påminnelse som henger, holder ikke de neste tilbake i seks timer.** `reminder.yml` har `timeout-minutes: 10`. En vanlig kjøring tar under et halvt minutt, men uten en grense stoppet GitHub den først etter seks timer, og `concurrency` holdt alle nye kjøringer tilbake så lenge. `actions/checkout` har `persist-credentials: false`, fordi jobben aldri pusher, så GitHubs token ikke ligger igjen i `.git/config` mens skriptet kjører. `worker/wrangler.jsonc` har den samme `compatibility_date` som workeren i Cloudflare (2026-12-05), så `wrangler deploy` ikke endrer den. Koden i workeren i Cloudflare er byttet til den i `worker/remind.js`. `worker/remind.test.mjs` sjekker tidsgrensen og `persist-credentials`.
- Ikke gjort: å laste bare de siste ukene ved oppstart (PERF-08, punkt 3). Uker på rad, saldoen, nedlastingen og fanen Uker trenger alle ukene, og historikken lastes nå bare ved oppstart. Sanntid med Broadcast (RT-02) venter til det er flere familier. Opptellingen av radene (PERF-09) er beholdt: uten den merker ikke appen at Supabase gir færre rader enn den ba om, og etter DB-01 koster den under 1 ms. Se del 7 i `CODE_REVIEW.md`.
- Nye tester: `supabase/test/15-ytelse.sql` (familien Berg, `f-15`) sjekker at ingen uke får bildet, at `claim_membership` ikke skriver uten endring, at ingen regel kaller funksjonen per rad, hvem som ser hva, indeksene, rettighetene og publiseringen. `99-etter-ny-kjoring.sql` sjekker at kopiene er tomme etter en ny kjøring. I `js/`: radene fra sanntid, lagringen som legges inn, uker og utbetalinger bak «Vis eldre», bildet fra katalogen og reglene med og uten oppslag. `scripts/sw.test.mjs` sjekker kopien først, nettet først, tidsgrensen og at versjonen er lik i `sw.js`, `index.html` og `personvern.html`.
- **Databasen er 1.20.0.** Kjør hele `supabase/schema.sql` på nytt i Supabase → SQL Editor. Rekkefølgen er fri. 1.19.0 av appen virker med den nye databasen, men viser ikke bildet i ukene før appen er oppdatert. Til filen er kjørt, får foreldrene en gul stripe, og 1.20.0 av appen virker med den gamle databasen.
- Hurtigbufferen heter `kryssav-v33`, og skriptene hentes som `?v=33`.

## 1.19.0 – 2026-12-08

Rettet åtte funn fra en ekstern kodegjennomgang av 1.18.1. Se vedlegg C i `CODE_REVIEW.md`.

- **Barnets telefon laster ikke lenger familien om og om igjen (LIVE-01).** Når barnet lastet familien, skrev databasen de åpne ukene på nytt, selv om ingenting var endret. Det ga en ny hendelse fra sanntid, og telefonen lastet familien igjen et halvt sekund senere, om og om igjen så lenge appen var åpen. Nå skriver `maintain_periods` bare når noe er endret.
- **To foreldre overskriver ikke hverandre (SAVE-01).** Endrer den ene navnet på et barn og den andre påminnelsen, fra hver sin telefon uten å laste på nytt, blir begge endringene stående. Før ble hele raden sendt, så den siste lagringen satte tilbake det den første hadde endret. Det gjelder voksne, barn, oppgaver, plikter og familiens innstillinger. Endrer begge det samme feltet, vinner den siste.
- **Godkjenning sjekker hvem som skal betale (PAY-01).** Har en annen forelder byttet betaler etter at Godkjenn ble åpnet, godkjennes ingenting, og forelderen får beskjed om å se over og godkjenne på nytt. Ny funksjon `payer_for` i databasen, som regner som `payerFor` i appen.
- **Teksten i et skjema blir ikke borte når innloggingen fornyes (AUTH-01).** Appen laster familien på nytt bare når kontoen er en annen, eller når den logges ut. Før skjedde det også når Supabase fornyet innloggingen, omtrent hver time.
- **Påminnelsen sendes ikke to ganger til de som fikk den (NOTIFY-01).** Svarer ntfy feil for én mottaker, prøver neste kjøring bare den. Ny kolonne `reminder_log.retry` med en hash av emnet, ikke emnet.
- **Bygget sletter ikke kildefilene (BUILD-01).** `scripts/build-site.mjs` stopper hvis målet er repoet, en mappe over det eller en annen mappe i repoet enn `_site`.
- **Service workeren gir det nye svaret selv når hurtigbufferen er full (SW-01).** Før fikk siden den gamle kopien hvis lagringen i cachen feilet.
- **Ingen fast dato eller eksempeladresser i koden (DEMO-01).** Prøvemodus og et nytt barn i databasen starter i dag med én uke om gangen, som en ny familie fra `create_family`. Før var standarden en fast dato og annenhver uke. `schema.sql` legger ikke lenger inn tre eksempeladresser første gang. README viser hvordan den første e-posten legges inn. Skjemaet for et nytt barn foreslår 7 og 6.
- Ikke gjort: forslagene om lagring i én transaksjon, egen innlasting av uken som går nå, og tester i nettleser. De står i `CODE_REVIEW.md`.
- Nye tester: vedlikehold uten endring, `payer_for` og betaler ved godkjenning (`supabase/test/14-sanntid-og-betaler.sql`), to foreldre som lagrer samtidig (`js/storage.test.js`), fornyet innlogging (`js/live.test.js`), varsel som feiler for én mottaker (`scripts/remind.test.mjs`), mål for bygget (`scripts/build-site.test.mjs`), cache som feiler (`scripts/sw.test.mjs`) og standardplanen (`js/logic.test.js`, `02-familiedata.sql`, `14-sanntid-og-betaler.sql`). Testene for godkjenning setter betaleren på uken. Testene av reglene bruker en fast ukeplan (`TEST_PLAN`).
- **Databasen er 1.19.0.** Familiens database i Supabase er alt oppdatert. Andre som har sin egen database, kjører hele `supabase/schema.sql` på nytt i Supabase → SQL Editor. Rekkefølgen er fri. Til filen er kjørt, får foreldrene en gul stripe, barnets telefon laster familien hele tiden som før, og påminnelsen sletter merket som i 1.18.0 når ingen fikk varselet.
- Hurtigbufferen heter `kryssav-v32`, og skriptene hentes som `?v=32`.

## 1.18.1 – 2026-12-06

Repoet heter nå `nilsrle/kryssav`, og appen ligger på https://nilsrle.github.io/kryssav/ . Koden i appen er uendret.

- **Den gamle adressen `https://nilsrle.github.io/fugl-arbeidsliste/` virker ikke lenger.** GitHub gir «404» og sender ikke videre. Legg appen på Hjem-skjerm på nytt fra den nye adressen. På iPhone må dere da logge inn på nytt med koden fra e-posten.
- **Bytt adressen i Supabase → Authentication → URL Configuration** (Site URL og Redirect URLs). Ellers sender Google-innloggingen og lenkene i e-posten til den gamle adressen.
- Workeren starter `nilsrle/kryssav` (`DEFAULT_REPO` i `worker/remind.js` og `GITHUB_REPO` i `worker/wrangler.jsonc`). Lim inn `worker/remind.js` på nytt i Cloudflare. Står `GITHUB_REPO` der med det gamle navnet, bytt den eller slett den. Tokenet trenger ikke endres.
- `package.json` heter `kryssav`.
- README har et nytt avsnitt, «Ny adresse», med stegene. README og AGENTS.md bruker det nye navnet og den nye adressen. Eldre oppføringer i endringsloggen og `docs/kodegjennomgang-2026-12-05.md` beholder det gamle navnet.
- Ingen endring i databasen eller hurtigbufferen. Databasen er fortsatt 1.18.0, og cachen heter fortsatt `kryssav-v31`.

## 1.18.0 – 2026-12-06

Rettet de logiske feilene fra kodegjennomgangen av 1.17.1 (`CODE_REVIEW.md`).

- **En uke uten oppgaver bryter ikke lenger rekken (LOGIC-01).** En uke der barnet ikke hadde noe å gjøre, verken teller eller bryter streaken. Det gjelder en ferieuke der foreldrene fjernet oppgavene, og en uke der søsken tok alle de felles oppgavene. Under Uker står det «Ingen oppgaver». En uke med et valg barnet ikke tok, bryter rekken som før. Ny funksjon `periodIsEmpty` i `js/logic.js`.
- **Påminnelsen teller bare det som ikke er huket av (LOGIC-02).** Har barnet huket av alt uten å sende inn, står det «Du har huket av alt. Husk å trykke Fullfør uke.» i stedet for «Du har fortsatt 7 oppgaver». Har familien slått på innsending ved ukeslutt, kommer det da ingen påminnelse.
- **Påminnelse på siste dag i uken (LOGIC-03).** Påminnelsen kommer også på barnets siste dag, til valgt klokkeslett, med tittelen «Siste dag i uken». Et barn med en kort uke uten den valgte ukedagen får nå også en påminnelse. Høyst én om dagen.
- **Påminnelsesskriptet tåler feil (OPS-07).** Dagen merkes før varselet sendes. Feiler merkingen, sendes ingenting, og neste kjøring prøver igjen. Svarer ntfy feil, slettes merket, så neste kjøring prøver igjen. Før kunne en feil i loggen gi det samme varselet mange ganger, stoppe påminnelsen for de andre familiene og gi foreldrene den gule stripen. Nå blir en feil en advarsel, de andre familiene får sin påminnelse, og tidspunktet lagres. Påminnelsen om betaling gjør det samme.
- **Påminnelsen henter bare det den trenger (PERF-05).** Bare åpne oppgaver, uten bilder og tekst, og bare dagens logg. Ukene og katalogen hentes ikke lenger. Før hentet den all historikk for alle familier hver gang.
- **Databasen godtar ikke et opphold som er like langt som syklusen (DATA-05).** Ny regel `children_stay_check` (`stay_days < cycle_days`), som appen allerede hadde.
- **Barnets feilmeldinger fra databasen sier «forslag» og «ny pris» (TEXT-01).** For eksempel «du har allerede 5 forslag som venter på svar» og «det er ingen ny pris å svare på». Appen sier «Navnet kan ha 80 tegn.».
- Påminnelsen kan slette i sine egne logger (`grant delete` på `reminder_log` og `pay_reminders` til `service_role`).
- Forklaringen under Mer → Varsler og under «Påminn meg» sier at påminnelsen også kommer siste dag.
- `publish` i `js/notify.js` tar en annen server, så testene av påminnelsen aldri sender til ntfy.sh (`NTFY_SERVER`).
- Nye tester: tomme uker, valg som ikke er tatt og felles oppgaver tatt av søsken (`js/logic.test.js`), påminnelsen med avhukede oppgaver, innsending ved ukeslutt og siste dag, merking før varsel, sletting av merket, at en feil ikke stopper de andre familiene og hva som hentes (`scripts/remind.test.mjs`), regelen for opphold og sletting i loggene (`supabase/test/`).
- **Kjør hele `supabase/schema.sql` på nytt i Supabase → SQL Editor.** Databasen er 1.18.0. Rekkefølgen er fri. Til filen er kjørt, får foreldrene en gul stripe, og påminnelsen sender som før, men kan ikke slette et merke når ntfy svarer feil. Da står det en advarsel i loggen.
- Hurtigbufferen heter `kryssav-v31`, og skriptene hentes som `?v=31`.

## 1.17.1 – 2026-12-05

Barnas fane Oppdrag sier ikke lenger «anbud» og «motbud». Barna skjønte ikke ordene. Inne i fanen heter det nå «arbeidsoppgave».

- Fanen heter fortsatt «Oppdrag».
- Skjemaet heter «Foreslå en arbeidsoppgave». Under står «Ser du noe hjemme som bør fikses? Si hva du vil gjøre, og hvor mye du vil ha for det.» Feltene heter «Hva vil du fikse?», «Hva er galt?», «Hvordan vil du fikse det?» og «Hvor mange kroner vil du ha?». Knappen heter «Send forslaget».
- Et motbud heter «Ny pris» hos barnet: «Du ba om 50 kr. En voksen vil gi deg 40 kr. Vil du gjøre det for 40 kr?»
- Listen heter «Arbeidsoppgavene dine». «En forelder ser på anbudet ditt» er nå «En voksen ser på forslaget ditt».
- I barnets liste under Oppgaver er raden merket «Din arbeidsoppgave», ikke «Ditt oppdrag».
- Forklaringen bak «?», beskjedene etter sending, trekking og svar, feilmeldingene i appen og «Dette vet appen om meg» bruker de samme ordene.
- Varslene til barnet heter «Du fikk ja til arbeidsoppgaven», «Ny pris på arbeidsoppgaven din», «Du fikk nei til arbeidsoppgaven» og «Arbeidsoppgaven er avlyst». Varselet om ny pris sier fortsatt «Svar under Oppdrag».
- Foreldrene ser fortsatt «oppdrag», «anbud» og «motbud» under Godkjenn, og varslene til de voksne er de samme.
- Noen sjeldne feilmeldinger kommer fra databasen (`child_action`) og sier fortsatt «anbud», «motbud» eller «oppdraget». Barnet ser dem bare etter 20 forslag på ett døgn, eller når skjermen er gammel. De er ikke endret, fordi det krever at schema.sql kjøres på nytt.
- Ny test: fanen heter Oppdrag, og innholdet i Oppdrag, Oppgaver og Meg sier aldri «oppdrag», «anbud» eller «motbud», i alle utfallene.
- Ny kodegjennomgang av 1.17.1 i `CODE_REVIEW.md`. Den gamle for 1.11.0 ligger i git-historikken (`git show 1151f86:CODE_REVIEW.md`). Nye funn: en uke uten oppgaver nullstiller streaken (LOGIC-01), påminnelsen teller oppgaver som er huket av (LOGIC-02), én feil i påminnelsesskriptet stopper resten og kan gi doble varsler (OPS-07), og påminnelsen henter all historikk hver gang (PERF-05). Ingen av dem er rettet ennå.
- Nytt dokument `docs/funksjonsforslag.md` med forslag til ny funksjonalitet fra et søk på nett, blant annet pause for et barn, påminnelse siste dag og varsler i appen.
- Hurtigbufferen heter `kryssav-v30`, og skriptene hentes som `?v=30`. Databasen er uendret.

## 1.17.0 – 2026-12-05

Ny designprofil. Målet er at barnet raskt finner neste oppgave og krysser den av, og at en forelder raskt ser hva som gjenstår. Alt står i `docs/designprofil.md`.

- Farger, skrift, avstander og hjørner er designtokens i `:root` i `css/app.css`: petrol `#073F3C` til knapper, aktive valg og avkrysning, oransje `#F5A623` til små fremhevinger, krem `#FAF8F2` som bakgrunn og blekk `#172E2D` til tekst, med egne tokens for sekundærtekst, skillelinjer, fokus, feil og fullført. All tekst har minst 4,5:1 i kontrast.
- Skriften er DM Sans fra Google Fonts, med systemfonten som reserve. Fredoka og Nunito er borte.
- Logoene: den liggende øverst hos forelderen og i personvernerklæringen, den stående på innloggingen. Logoen hos forelderen heter «KryssAv» for skjermlesere. Ikonene på hjemskjermen og i fanen er fuglen fra logoen på krem, sjekket med rund og avrundet beskjæring. Fuglen i appen er tegnet på nytt som logo-fuglen, med de samme antrekkene.
- Oppgaveraden: avkrysningen er en egen knapp på 48 x 48 px til venstre. En åpen oppgave har en tydelig petrol ramme. En fullført har hvit hake på petrol og lys grønn rad. Beløpet står under navnet, så navnet får plass. Den første som ikke er huket av, er merket «Neste». Innsendt og godkjent har samme hake, uten å være en knapp. Skjermlesere hører «Ferdig» eller «Ikke ferdig» og om knappen er trykket.
- Forelderen ser «Denne uken» under Oppgaver: barnets oppgaver denne uken, med det som gjenstår først og status med ord. Linjen «har huket av n av m» i katalogen er flyttet dit.
- En uke uten oppgaver sier «Ingen oppgaver denne uken» hos barnet og forelderen.
- Nettbrett, fra 760 px: uken til venstre og oppgavene til høyre, hos barnet og under Oppgaver, Penger og Uker hos forelderen. Radene er høyst 600 px brede. «Send inn» står nederst i oppgavekolonnen.
- Knapper, merkelapper, felt, faner, beskjeder, dialoger og prøvemodus bruker de nye fargene. «Venter» er lys oransje, ikke blå. Med 200 % tekst ruller ingen side sidelengs. I Windows med høy kontrast får haken systemfargene.
- Snakkeboblen «Du er en fugl!» er fjernet. Logoene og fuglen i toppen er ikke lenger knapper.
- Statuslinjen og bakgrunnen når appen starter, er krem (`theme-color` og manifestet).
- Nye tester: avkrysningen og raden (navn, `aria-pressed`, `checked`, én «Neste», to adskilte knapper), tomme uker, «Denne uken», logoene, og at fargene, skriften og logoene står der designprofilen sier.
- Hurtigbufferen heter `kryssav-v29`, og skriptene hentes som `?v=29`. Databasen er uendret.

## 1.16.0 – 2026-12-05

Appen heter KryssAv. Den skal flytte til kryssav.no når domenet er på plass.

- Navnet står i fanen i nettleseren, under ikonet på hjemskjermen, øverst på innloggingssiden, i veiledningen for Hjem-skjerm, i personvernerklæringen og i testvarselet. Maskoten heter fortsatt fuglen, og «Hei, {navn}» bruker barnets navn som før.
- Filene som lastes ned, heter `kryssav-{dag}.json`, `kryssav-utbetalinger-{dag}.csv` og `kryssav-{dag}-for-sletting.json`.
- Beskrivelsen i manifestet er «Oppgaver, godkjenning og lommepenger for barna.».
- Navnene brukerne ikke ser, er også byttet, fordi ingen brukte appen ennå. Det som lagres på telefonen, heter `kryssav-v1`, `kryssav-familie`, `kryssav-barn`, `kryssav-rolle` og `kryssav-sett-utbetaling`. Det som var lagret under `fugl-`-navnene, blir ikke flyttet, så prøvedata og valgt familie og barn er borte første gang 1.16.0 åpnes. Innloggingen blir stående.
- Hurtigbufferen heter `kryssav-v28`, og skriptene hentes som `?v=28`. De gamle `fugl-v…`-cachene slettes når den nye service workeren tar over.
- Oppsettet i `js/config.js` heter `window.KRYSSAV_CONFIG`, og eksportformatet er `kryssav-eksport`.
- Nye emner i ntfy begynner med `kryssav-`, og sanntidskanalen heter `kryssav-{familie}`. Emnene som allerede er lagret, virker som før.
- Workeren heter `kryssav-paminnelse` i `worker/wrangler.jsonc`. Den som ligger i Cloudflare, virker som før. README sier hvordan den kan få nytt navn uten at påminnelsen starter to ganger.
- Nye tester: navnet står riktig i sidene, manifestet, innloggingen og testvarselet, og verken «Fugleappen», `FUGL_CONFIG` eller navn som begynner med `fugl-`, står i filene som publiseres. Service workeren sletter både `fugl-v…` og `kryssav-v…`, men ikke andre cacher.
- Databasen er uendret. `schema.sql` har bare fått nytt navn i første linje, og trenger ikke kjøres. Databasen bruker fortsatt `fugl.` i noen interne innstillinger.
- Utenfor repoet: bytt appnavnet i Google (Branding), og i e-postene i Supabase hvis det gamle navnet står der. Se README, «Navnet KryssAv».

## 1.15.0 – 2026-12-05

Innloggingen og kodene for å bli med, etter funn i `CODE_REVIEW.md`.

- Får noen ikke e-postkoden, sier appen hvorfor (OPS-04). Uten egen e-posttjeneste i Supabase sendes koden bare til medlemmer av Supabase-teamet. Da ber appen om Google-innlogging eller en kode fra en voksen. Appen sier også fra når det er sendt for mange koder, når det må gå et minutt, når adressen ser feil ut, og når nettet er borte. Før sto det bare «Kunne ikke sende koden.». Svaret fra Supabase og e-postadressen står aldri i feilen.
- Flere trykk på «Send kode» sender én e-post, og «Sender koden …» vises mens den venter. Hvert forsøk får sitt eget token fra sjekken mot roboter (CODE-03).
- Ved utlogging glemmer telefonen familien, barnet og hvilke utbetalinger som er feiret (CODE-04). Prøvedataene blir stående.
- En kode for en voksen gjelder i 5 minutter, ikke 15 (SEC-11). Appen spør før den lager koden, og viser den med en advarsel om at den gir full tilgang. De voksne får varselet «Ny forelder» når noen kommer inn med en slik kode, med familiens navn og hvem som laget koden. En e-post som står som barn i familien, kan ikke bruke en kode for en voksen.
- Hvem som opprettet en familie, og når, kan ikke endres fra appen (SEC-13). Før kunne en forelder gi bort en familie og opprette flere enn tre.
- `schema.sql` må kjøres i Supabase → SQL Editor. Rekkefølgen er fri.
- Nye tester: feilmeldingene for e-postkoden, advarselen på koden for en voksen, og i databasen koden for en voksen (5 minutter, varsel, barnets e-post) og `created_by`. Nettlesersjekk av flere trykk, spørsmålet før koden og utloggingen.
- Service workeren bruker `fugl-v27`.

## 1.14.0 – 2026-12-05

Påminnelsen startes fra Cloudflare, og foreldrene ser når den kjørte sist (OPS-03 i `CODE_REVIEW.md`).

- GitHub kjørte den planlagte påminnelsen bare én eller to ganger i døgnet, ikke to ganger i timen. De fleste påminnelsene falt bort, og kjøringene var grønne. Nå starter en Cloudflare Worker (`worker/remind.js`) jobben 8 og 38 minutter over hver time. Workeren ber bare GitHub kjøre `reminder.yml` (`workflow_dispatch`). Påminnelsen kjører fortsatt i GitHub Actions, og nøkkelen til Supabase ligger bare der. Workeren trenger et fine-grained token med «Actions: Read and write» på repoet. Planen i GitHub er beholdt som reserve. Se README, «Start påminnelsen fra Cloudflare».
- Hver kjøring som har lest tabellene og sjekket familiene, lagrer når den kjørte, med den nye databasefunksjonen `reminder_ran`. Bare service-nøkkelen kan kalle den. Under Mer → Varsler står «Påminnelsen kjørte sist …». Er det mer enn tre timer siden, får foreldrene en gul stripe øverst. Barnet ser ingen av delene.
- Run workflow har et valg, «Send testvarsel nå …». Det er ikke krysset av som standard. Før var hver manuelle kjøring et testvarsel. Workeren sender aldri testvarsel.
- Mangler hemmelighetene i GitHub, blir en vanlig kjøring rød også når workeren startet den. Før gjaldt det bare kjøringer fra planen.
- `schema.sql` må kjøres i Supabase → SQL Editor. Rekkefølgen er fri: 1.13.0 av appen virker med den nye databasen, og med den gamle databasen går påminnelsen som før, med en gul advarsel i loggen om at tidspunktet ikke er lagret. Sett opp workeren når 1.14.0 er på `main`.
- Nye tester: tilgangen til `reminder_ran` og at tidspunktet beholdes når `schema.sql` kjøres på nytt (`01-tilgang.sql`, `99-etter-ny-kjoring.sql`), at påminnelsen lagrer tidspunktet og tåler en eldre database (`scripts/remind.test.mjs`), workeren med en falsk `fetch` (`worker/remind.test.mjs`), den gule stripen (`reminderWarning`), tidspunktet i norsk tid (`formatMoment`) og linjen under Varsler.
- Service workeren bruker `fugl-v26`.
- README: stegene for workeren bruker navnene i Cloudflare-dashbordet («Create application → Start with Hello World!»). Å skru av adressen er valgfritt.

## 1.13.0 – 2026-12-05

Rettelser etter kodegjennomgangen av 1.11.0 fra 5. desember (FUGL-01 til FUGL-05). Gjennomgangen står uendret i `docs/kodegjennomgang-2026-12-05.md`.

GitHub Pages publiserer bare appen (FUGL-01):

- `pages.yml` laster ikke lenger opp hele repoet. `scripts/build-site.mjs` kopierer sidene, skriptene, stilarket, manifestet, service workeren og ikonene til `_site`, og bare den publiseres. README, `supabase/`, `docs/`, testene og skriptene er ikke lenger på nettstedet. Adressene er de samme.
- Bygget stopper hvis en side, manifestet, `sw.js` eller et skript peker på en fil som ikke er med. `scripts/build-site.test.mjs` sjekker det, og at README, SQL og tester ikke kommer med.
- Dokumentasjonen bruker et oppdiktet barn, en oppdiktet familie og oppdiktede datoer i eksemplene på ukeplanen. Filene som ble publisert før, ligger fortsatt i Git-historikken.

Godkjenning og tilbakesending fra to telefoner (FUGL-02):

- «Send tilbake» og «Avvis» lagres av den nye databasefunksjonen `send_back`, med samme lås på uken som `approve_week`. Den sjekker at den som sender, er forelder i familien, og at alle oppgavene fortsatt venter. Har en annen forelder godkjent eller sendt tilbake i mellomtiden, lagres ingenting, appen laster uken på nytt og sier at uken er endret. Før gikk tilbakesendingen gjennom den vanlige lagringen, som ikke sjekket hva som var lagret, så en godkjent oppgave kunne bli åpen igjen mens utbetalingen sto.
- `approve_week` godkjenner bare oppgaver som fortsatt venter når de lagres. Sender en annen telefon tilbake samtidig, stopper godkjenningen i stedet for å godkjenne over den.
- Den vanlige lagringen kan ikke lenger endre status, beløp eller uke på en godkjent oppgave, åpne en oppgave som er «ikke gjort», eller godkjenne. Bare `approve_week` og `send_back` endrer en vurdering (`guard_instance` og flagget `fugl.review`).
- Mangler `approve_week` eller `send_back` i databasen, lagrer appen ikke lenger med den vanlige lagringen. Den sier at databasen ikke er oppdatert.
- Barnet får varsel om tilbakesendingen bare når den er lagret, som før.
- Nye databasetester i `13-tilbakesending.sql` med den oppdiktede familien Fjell: tilgang, gyldig tilbakesending, begge rekkefølgene, uke som er over, vanlig lagring som prøver å overstyre, og at godkjente oppgaver og utbetalinger stemmer. `supabase/test/samtidig/` kjører to tilkoblinger samtidig, der den ene holder en lås. Prøvemodus lagrer som før.
- `schema.sql` må kjøres i Supabase → SQL Editor **før** appen publiseres. 1.12.0 av appen virker med den nye databasen. Med den gamle databasen kan 1.13.0 av appen ikke sende tilbake.

Loggen fra påminnelsen har ikke svar fra Supabase (FUGL-03):

- Feiler et kall, skriver `scripts/remind.mjs` bare tabellen eller funksjonen, HTTP-statusen og feilkoden, for eksempel `children → 403 (42501)`, og hintet som før. Før kom hele svaret fra Supabase med i feilmeldingen, og loggen i Actions er offentlig. Et svar som ikke er JSON, og andre feil, skrives uten tekst fra svaret. Kjøringen blir fortsatt rød.
- `scripts/remind.test.mjs` kjører påminnelsen mot en falsk Supabase som svarer med feil og oppdiktede verdier, og sjekker at koden og hintet står i loggen, men ikke verdiene eller nøkkelen.

Endringer fra en annen telefon kommer frem (FUGL-04):

- Kom en endring fra sanntid mens appen lagret, rett etter en lagring, eller mens et skjema var åpent, ble den forkastet. Da så telefonen den ikke før neste endring. Nå venter én innlasting til det er trygt, og flere endringer blir én innlasting. Det som er skrevet i skjemaet, blir stående. Byttes familien, eller logger noen ut, glemmes den.
- Den nye `js/live.js` holder køen. `js/live.test.js` tester den med en falsk klokke.

Bare Fugleappens egne cacher slettes (FUGL-05):

- Når en ny versjon tar over, sletter `sw.js` bare de gamle `fugl-v`-cachene. Før slettet den alle cacher på adressen, også cachene til andre GitHub Pages-sider på samme adresse. `scripts/sw.test.mjs` tester det med falske cacher.

Annet:

- Hurtigbufferen er `fugl-v25`, og skriptene hentes som `?v=25`. `js/live.js` er med i importkartet, i `sw.js` og i bygget.

## 1.12.0 – 2026-12-05

Sletting av en familie kan angres i sju dager, og telefonen laster ned alt familien har før noe slettes (DATA-03 i `CODE_REVIEW.md`). Den nye kodegjennomgangen av 1.11.0 er med.

Myk sletting av en familie:

- «Slett hele familien» sletter ikke lenger alt med en gang. Ingen kommer inn i familien, kodene slettes, og de voksne med emne får «Familien er slettet» med hvem som gjorde det.
- I sju dager ser en forelder som var med, kortet «Slettet familie» med «Angre sletting», både i appen og på startsiden, som da heter «Familien er slettet». Den som angrer, henter tilbake familien med alle som var med, og de voksne får varsel.
- Etter sju dager slettes alt for godt. Det skjer neste gang noen logger inn eller påminnelsen kjører (`purge_deleted_families`). En slettet familie får ingen påminnelser.
- Databasen: `families.deleted_at` og `deleted_by`, tabellen `deleted_members`, de nye `restore_family` og `purge_deleted_families` (bare service-nøkkelen), og vakten `guard_family_deletion`, så ingen kan sette datoen for slettingen selv. `claim_membership` gir listen `deleted`, og invitasjoner til en slettet familie vises ikke og kan ikke godtas. Tilgangen følger `members` som før, så ingen tilgangsregel er endret.

Nedlasting før sletting:

- Før et barn eller familien slettes, laster telefonen ned alt familien har som `fugleappen-{dag}-for-sletting.json`. Det er den samme filen som «Last ned» under Mer → Konto og personvern. Et barn slettes fortsatt for godt med en gang, men alt barnet hadde, står i filen.

Dokumentasjon:

- `CODE_REVIEW.md` er skrevet på nytt for 1.11.0, med modenhet per område, funn etter alvor (P0, P1, P2) og en handlingsplan med fem steg. De tre kritiske: påminnelsen har bare kjørt én til to ganger i døgnet fra GitHub Actions, så de fleste påminnelsene blir aldri sendt (OPS-03). E-postkoden kommer bare frem til medlemmer av Supabase-teamet uten egen SMTP, og det må sjekkes (OPS-04). Sletting av et barn eller en familie kan ikke angres, og det finnes ingen automatisk sikkerhetskopi (DATA-03, delvis rettet her). Funnene fra 1.5.0 står med status i vedlegg A, med de samme ID-ene.
- `PRODUCT_ANALYSIS.md` viser til handlingsplanen i den nye gjennomgangen i stedet for fasene A, B og C, og sier at CAPTCHA kom i 1.11.0.
- README, `personvern.html`, `docs/regler.md`, `docs/arkitektur.md`, `docs/sikkerhetskopi.md` og AGENTS.md beskriver angrefristen. README sa fortsatt at et barn ikke kan slettes i appen. Det er rettet.

Annet:

- Nye databasetester i `12-sletting-og-invitasjoner.sql` og `99-etter-ny-kjoring.sql`, og `01-tilgang.sql` sjekker at `anon` og en fremmed ikke kan kalle de nye funksjonene. `render.test.js` sjekker kortet «Slettet familie» med tekst som prøver å bli HTML.
- Hurtigbufferen er `fugl-v24`, og skriptene hentes som `?v=24`.
- `schema.sql` må kjøres i Supabase → SQL Editor **før** merge. Den virker også med 1.11.0 av appen. Kjøres den etter, sier 1.12.0 av appen at slettingen kan angres, mens databasen fortsatt sletter alt med en gang.

## 1.11.0 – 2026-12-05

Den siste delen før andre familier kan slippe til: ingen blir med i en familie uten å svare ja (SEC-06), en forelder kan slette et barn eller hele familien (P-02), appen har en personvernerklæring, og innloggingen kan ha en sjekk mot roboter med Cloudflare Turnstile (SEC-08). Brukeren valgte Turnstile.

Invitasjoner (SEC-06):

- En e-post i familielisten er nå en invitasjon. Den som logger inn, ser «Invitasjon: Berg vil ha deg med som Ola» og trykker «Bli med» eller «Nei takk». Før ble kontoen med av seg selv.
- `claim_membership` gir listen `invites` og legger ikke inn medlemskap. `accept_invite` legger det inn. `decline_invite` fjerner e-posten fra familielisten. Begge krever bekreftet e-post. `handle_new_user` gjør ingenting lenger.
- Kontoer som allerede er med, merker ingen forskjell. Endres rollen eller barnet i familielisten, følger kontoen med som før.
- Fjernes en forelder fra familielisten, eller blir en forelder barn, får de voksne varselet «En forelder er fjernet» med navnet og hvem som gjorde det. E-posten står ikke i varselet.

Sletting (P-02):

- Mer → Barna, trykk på barnet og «Slett …» nederst. Ukene, utbetalingene, anbudene, sparemålene, pliktene, påminnelsene, kontoene og oppgavene bare barnet har, slettes. Felles oppgaver blir. En felles oppgave barnet hadde tatt i en uke som ikke er stengt, blir ledig igjen. Det siste barnet kan ikke slettes alene. Databasen gjør det i én transaksjon (`delete_child`). I prøvemodus gjør `removeChild` det samme.
- Mer → Konto og personvern → «Slett hele familien». Familiens navn må skrives. `delete_family` sletter alt familien har, uten varsler. Kontoene i Supabase blir, men er ikke med i familien lenger.
- Begge spør først.

Personvern:

- Ny side `personvern.html`: hvem som er ansvarlig og hvordan han nås, at databasen ligger i Irland (EU), hva appen lagrer og hvorfor, hvilke tjenester som får opplysninger, hvor lenge, og hvordan familien ser, tar med, retter og sletter dataene. Lenken står på innloggingen, «Ikke med ennå», Mer → Konto og personvern og Meg.
- «Hva appen lagrer» sier hvor et barn og familien slettes, og at Cloudflare Turnstile ser innloggingen når den er på.

CAPTCHA (SEC-08):

- `turnstileSiteKey` i `js/config.js`. Tom streng betyr av. Site key fra brukerens Cloudflare-konto er lagt inn. Med en site key får e-postkoden og innloggingen med kode et token fra Turnstile. Feiler Turnstile, sendes innloggingen uten token, og Supabase avgjør. De fleste ser ingenting. Vil Cloudflare at personen trykker, kommer en liten boks nederst på skjermen.
- Rekkefølgen står i README: site key i appen først, så secret key i Supabase → Authentication → Attack Protection. Ellers stopper Supabase innloggingen med e-post og kode. Brukeren har lagt inn begge.

Innloggingssiden:

- Øverst står det kort hva appen er: oppgaver hjemme som blir til lommepenger, at barna huker av og voksne godkjenner og betaler, og at barna kan by på egne oppdrag og spare. Brukeren ba om det.

Ellers:

- Nye tester: `supabase/test/12-sletting-og-invitasjoner.sql`, Nils' invitasjon i `01-tilgang.sql`, `removeChild` i `js/logic.test.js`, og invitasjoner, sletting og innloggingen i `js/render.test.js`. De andre databasetestene svarer ja med `test.accept_invites()`.
- Hurtigbufferen er `fugl-v23`, og skriptene hentes som `?v=23`. `personvern.html` er med i hurtigbufferen.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor. Til den er kjørt, blir nye kontoer med av seg selv som før, og sletting gir beskjed om at databasen ikke er oppdatert.

## 1.10.0 – 2026-12-05

Nye familier kan komme i gang uten hjelp (P-04). En forelder kan opprette en familie i appen, lage koder for å bli med, og et barn kan logge inn med kode uten e-post. Den som er med i flere familier, kan bytte. Brukeren bestemte at alle som logger inn, kan opprette en familie, og at barnet kan bruke både kode og e-post.

Opprett en familie:

- `create_family` lager familien, én voksen, det første barnet med uke fra i dag hver uke, og forelderens konto. Den nye familien har ingen oppgaver.
- Det er av til det slås på i SQL Editor: `update public.app_settings set open_families = true;`. Da ser den som ikke er med i noen familie, «Opprett en ny familie». Forelderen ser det også under Mer.
- Bare en konto med bekreftet e-post kan opprette en familie. Høyst 3 per konto og 30 i timen til sammen.

Koder:

- Under Mer → Konto og personvern lager forelderen en kode for et barn eller en voksen. Koden har 10 tegn uten I, L, O og U, gjelder i 15 minutter og kan brukes én gang. Den lagres bare som en hash (`join_codes`). Høyst 20 koder per familie i døgnet.
- Den som ikke er med i noen familie, ser «Ikke med ennå» med feltet for koden. Under Mer og Meg står «Bli med i en annen familie med kode».
- En voksen må ha logget inn med e-post eller Google. E-posten legges i familielisten. Et barn med e-post havner også der.
- Et barn uten e-post kan logge inn med koden rett fra innloggingssiden når `codeLogin: true` står i `js/config.js` og Anonymous Sign-Ins er slått på i Supabase. Telefonen blir med som `via = 'code'`, og forelderen kan fjerne den under «Telefoner som logget inn med kode». Appen spør før en slik telefon logger ut.
- Etter 10 feil forsøk på en konto i timen, eller 300 til sammen på 10 minutter, avvises alle koder en stund (`code_attempts`).
- `claim_membership` beholder medlemskap fra en kode. En konto uten e-post og uten familie blir bedt om koden.

Flere familier:

- Den som er med i flere familier, bytter under Mer (forelder) eller Meg (barn). Rollen kan være forskjellig i hver familie.
- «Hva appen lagrer» og «Dette vet appen om meg» sier hva som lagres om telefoner som logget inn med kode.

Ellers:

- `members` har `created_at`, og `families` har `created_by`. To telefoner uten e-post kan være med i samme familie.
- Nye tester: `supabase/test/11-familier-og-koder.sql`, flere sjekker for `anon` i `01-tilgang.sql` og `99-etter-ny-kjoring.sql`, og tester av skjermene og feilmeldingene i `js/render.test.js` og `js/storage.test.js`.
- Hurtigbufferen er `fugl-v22`, og skriptene hentes som `?v=22`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor. Til den er kjørt, sier appen at databasen ikke kjenner koder og nye familier ennå. Resten virker som før.

## 1.9.0 – 2026-12-05

Grunnmuren før flere familier kan ta appen i bruk: barna ser ikke lenger emnene til de voksne (SEC-02), databasen har grenser mot misbruk (SEC-08), og nye familier får ikke Fugl, Mamma og Nils i tekstene (CODE-01).

Varsler og emner (SEC-02):

- Bare foreldrene kan lese de voksne i `adults`, med emnene deres. Før kunne et barn lese emnene og dermed følge med på varslene om søsknene, og sende falske varsler til foreldrene.
- Varslene som starter hos barnet, sendes nå fra databasen: «Venter på godkjenning» når uken sendes inn, «Nytt anbud fra …» og svaret på et motbud. `child_action` sender dem med pg_net etter at handlingen er lagret. Teksten er den samme som før. Feiler sendingen, går barnets handling likevel gjennom. Rulles handlingen tilbake, sendes ingenting.
- `schema.sql` slår på pg_net. Går ikke det, står det en advarsel i SQL Editor, og foreldrene får en gul stripe i appen om å slå på pg_net i Supabase → Database → Extensions. `schema_version.notify` sier om databasen kan sende.
- De gamle emnene i `families` (`ntfy_nils` og `ntfy_mor`) tømmes når de er flyttet til de voksne. Alle i familien kan lese `families`.
- Barnets telefon sender selv bare i prøvemodus og mot en database som ikke er oppdatert. Da ser barnet fortsatt emnene.
- Barna kan ha sett emnene til de voksne før denne versjonen. Lag gjerne nye emner under Mer → Varsler → Avansert, og abonner på dem i ntfy-appen.

Grenser (SEC-08):

- Tekst har en øvre lengde i databasen: navn på oppgaver og plikter 200 tegn, forklaring 10 000, bilde 400 000, høyst 30 punkter, beskjeder og tilbakemeldinger 2 000, barnets navn 60, kontonavn 80 og e-post 254. Grensene er romslige, så det som er lagret, fortsatt passer. Er en gammel rad for stor, står det en advarsel i SQL Editor.
- En familie kan ha høyst 12 barn, 200 oppgaver, 50 hverdagsplikter, 30 kontoer og 6 voksne (`guard_family_size`). En oppgave som finnes, kan alltid lagres.
- Et barn kan sende høyst 20 anbud og lage høyst 20 sparemål i døgnet.
- Appen har de samme antallene (`LIMITS` i `js/logic.js`) og lavere grenser i skjemaene: navn 80 tegn, forklaring 2 000, hvert punkt 120 og valggruppe 40. Foreldrene får en beskjed før databasen sier nei.

Nøytrale tekster (CODE-01):

- Hjelpeteksten om familiens navn bruker det første barnets navn. Familienavnet har ikke lenger «Mamma og Nils» som eksempel.
- Standardoppgaven «Hjelp til med middag» sier «Spør en voksen». Det gjelder nye familier og prøvemodus.

Ellers:

- Nye tester: `supabase/test/10-varsler-og-grenser.sql` (varslene, at barn og foreldre ikke kan sende selv, grensene for lengde og antall, og at grensene gjelder én familie) og en test i `js/logic.test.js` som sjekker at antallene er de samme i appen og databasen. `supabase/test/supabase.sql` har en `net.http_post` som lagrer i stedet for å sende.
- Hurtigbufferen er `fugl-v21`, og skriptene hentes som `?v=21`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor, helst før denne versjonen publiseres. Til den er kjørt, varsler barnets telefon som før.

## 1.8.0 – 2026-12-05

Sparemål for barnet (P-12), og resten av betalingshjelpen: en knapp som åpner Vipps, og en påminnelse til den som skal betale (P-13).

Sparemål:

- Under Meg kan barnet lage ett sparemål om gangen: hva det sparer til, og hva det koster. Stolpen fylles med det barnet har tjent siden målet ble satt. Det er alt som er godkjent fra da av, med bonus, betalt eller ikke. Det som var tjent før, teller ikke. Brukeren bestemte regelen: «det som er tjent siden målet ble satt».
- Barnet kan endre navnet og beløpet under «Endre målet». Da teller det fortsatt fra da målet ble satt. Når målet er nådd, står «Nådd!» og «Lag et nytt mål». Et nytt mål starter på null. Barnet kan også avslutte et mål før det er nådd. Appen spør først.
- Foreldrene ser barnets mål under Penger, men kan ikke endre det. Søsken ser ikke hverandres mål.
- Ny tabell `goals` med RLS. Barnet lager og endrer målet med `child_action` (`set_goal` og `end_goal`). Ingen skriver i tabellen direkte. En unik indeks gir høyst ett aktivt mål per barn. Målene er med i sanntid, i nedlastingen, i «Hva appen lagrer» og i «Dette vet appen om meg».
- Mangler tabellen fordi `schema.sql` ikke er kjørt, virker resten av appen. Foreldrene får den gule stripen.

Betaling:

- Hver rad under «Å betale» har fått «Åpne Vipps». Den kopierer beløpet og åpner Vipps-appen. Mottakeren velger du i Vipps. Vipps har ingen dokumentert lenke som fyller inn mottaker og beløp for en privat overføring, og barnets telefonnummer skal ikke lagres for dette. Åpner ikke Vipps seg, for eksempel på en PC, sier appen fra og viser beløpet.
- «Ubetalt i N dager» vises nå fra dagen etter godkjenningen, med «Ubetalt i 1 dag» første dag. Før kom den etter tre dager.
- Den som skal betale, får en påminnelse dagen etter en godkjenning som ikke er markert som betalt. Brukeren bestemte «påminnelse etter 1 dag». Den kommer på familiens tid for påminnelser (standard klokken 18), hvilken som helst ukedag, og bare én gang per utbetaling. Har flere barn noe til gode, står alt i én melding, for eksempel «Fugl venter på 140 kr og Ola på 90 kr». Den går bare til den voksne som skal betale, og bare hvis den voksne har et emne.
- Ny tabell `pay_reminders` husker hvilke utbetalinger som har fått påminnelse. Bare påminnelsen i GitHub Actions bruker den. `service_role` får lese `payouts` og `pay_reminders` og skrive i `pay_reminders`. Ingen innlogget bruker kan lese eller skrive den.
- Påminnelsen om betaling følger samme regel når oppdraget kjøres manuelt. Kan den ikke lese tabellene fordi `schema.sql` ikke er kjørt, skriver loggen et gult varsel, og barna får påminnelsen som før.

Ellers:

- Nye tester i `js/logic.test.js` (`payerReminders`, `goalProgress`, `setGoal`, `endGoal`, `validateGoal`), `js/render.test.js` (Vipps-knappen, «Ubetalt i 1 dag», sparemålet på Meg og Penger, og sparemålet med tekst som prøver å bli HTML), `js/storage.test.js` (sparemål fra databasen, telefonen og i eksporten, og at forelderen aldri skriver dem), `supabase/test/08-godkjenning.sql` (`pay_reminders`) og ny `supabase/test/09-sparemal.sql`.
- Hurtigbufferen er `fugl-v20`, og skriptene hentes som `?v=20`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor, helst før denne versjonen publiseres. Filen virker også med 1.7.0.

## 1.7.0 – 2026-12-05

Godkjenningen lagres samlet i databasen, og forelderens lagring overskriver ikke lenger barnets avhuking (P-03, DATA-02, DATA-01).

- Ny databasefunksjon `approve_week`. Når en forelder trykker «Godkjenn», lagres oppgavene, bonusen, uken og utbetalingen i én transaksjon. Feiler noe, er ingenting lagret. Før var det tre lagringer etter hverandre, og nettet kunne falle mellom dem.
- Har barnet sendt inn mer, eller er noe sendt tilbake, siden forelderen åpnet Godkjenn, godkjennes ingenting. Forelderen får beskjed om å se over og godkjenne på nytt, og listen lastes på nytt. Det samme skjer hvis beløpet eller bonusen er endret imens.
- Beløpene regnes ut i databasen med de samme reglene som i appen (`approvePending`). Utbetalingen får tidspunktet fra databasen.
- Funksjonen sjekker at den som godkjenner, er forelder i familien, og at den som skal betale, er en av familiens voksne. `anon` kan ikke kalle den.
- Prøvemodus lagrer som før. Er `schema.sql` ikke kjørt ennå, lagrer appen også som før, så godkjenning virker hele tiden.
- Nye databasetester i `supabase/test/08-godkjenning.sql`: tilgang, uke som er endret, feil beløp, manglende bonus, betaler fra en annen familie, at alt rulles tilbake når utbetalingen avvises, ny godkjenning av samme uke, og at bonusen gis én gang.
- Forelderen sender bare kolonnene som er endret på uker og oppgaver i uken som finnes, med `update`, ikke hele raden. Endrer en forelder en oppgave mens barnet huker av, blir avhukingen stående. Før kunne den gamle kopien hos forelderen sette `checked` tilbake. Like endringer på flere rader sendes samlet, for eksempel nytt beløp på alle åpne kopier. Nye uker og oppgaver sendes hele som før.
- Databasen har en versjon (`schema_version`, ARC-02). Den settes nederst i `schema.sql`. Er den eldre enn det appen trenger (`DB_VERSION` i `js/storage.js`), eller mangler den, får foreldrene en gul stripe om å kjøre `schema.sql` på nytt. Barna ser den ikke. Alle innloggede kan lese versjonen, ingen kan endre den fra appen.
- De tre funksjonene som sto to ganger i `schema.sql` (`handle_new_user`, `guard_instance` og `guard_period`), står nå én gang. Den gamle `guard_instance` med `member_role()` er borte. Det som gjelder, er det samme som før.
- Nye tester i `js/storage.test.js` for det appen sender til `approve_week`, for at bare det som er endret sendes, og for at versjonen i `schema.sql` er den samme som `DB_VERSION`.
- Betalingshjelp (P-13): hver rad under «Å betale» har «Kopier beløp» ved siden av «Marker som betalt». Bare tallet kopieres, så det kan limes rett inn i Vipps eller nettbanken. Har en utbetaling ventet i tre dager eller mer, står det «Ubetalt i 4 dager» med rødt. Dagene regnes i norsk tid fra godkjenningen (`unpaidDays`). En lenke rett til Vipps og en påminnelse til den som skal betale, er ikke laget ennå.
- Personvern i praksis, første del (P-02, PRIV-01). Under Mer → Konto og personvern står «Hva appen lagrer», og to knapper laster ned familiens data: «Alt (JSON)» med radene i samme form som tabellene, og «Utbetalinger (CSV)» med semikolon for norsk Excel. Filen lages på telefonen av det som er lastet, og sendes ikke noe sted. Tekst i CSV-en som starter med `=`, `+`, `-` eller `@`, får en apostrof foran, så regnearket ikke leser den som en formel. Barnet har «Dette vet appen om meg» nederst på Meg. Sletting av et barn eller en familie i appen er ikke laget ennå.
- Historikk for barnet (P-15): «Utbetalinger» på Meg er blitt «Det jeg har fått til». Hver uke som er godkjent, får én linje med oppgavene, beløpet med bonus, takken fra forelderen, «Hel uke» hvis den telte for uker på rad, og om den er betalt. De åtte siste ukene vises (`weeksAchieved`).
- Ny `docs/sikkerhetskopi.md` (OPS-02): hva Supabase tar vare på på gratis- og Pro-planen, en egen kopi en gang i uken med Supabase CLI, og hvordan rader eller hele prosjektet legges tilbake. README har en kort del om det.
- Ny `js/render.test.js` (TEST-01). Den legger tekst som prøver å bli HTML (`<img onerror>`, `<script>` og en `javascript:`-adresse) i alle feltene som kommer fra databasen, og tegner alle skjermene til barnet og forelderen, skjemaene, feiringen, innloggingen og den avviste kontoen. Ingenting av det skal bli HTML. Testen slår ut hvis escaping fjernes fra et felt.
- Hurtigbufferen er `fugl-v19`, og skriptene hentes som `?v=19`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor. Filen virker også med 1.6.1.

## 1.6.1 – 2026-12-05

Påminnelsen i GitHub Actions virker i nyere Supabase-prosjekter.

- `schema.sql` gir `service_role` det påminnelsen trenger: lese familiene, de voksne, barna, oppgavene og ukene, og skrive i påminnelsesloggen. Nyere Supabase-prosjekter gir ikke service-nøkkelen tilgang til tabellene av seg selv, og påminnelsen stoppet med «permission denied for table children».
- `SUPABASE_URL` virker også med `/rest/v1/` til slutt, slik adressen står under Data API i Supabase. Før ga det feilen `PGRST125`.
- Feiler påminnelsen, sier loggen hva som er galt: feil adresse, feil nøkkel, manglende tilgang eller en database som ikke er oppdatert. Før sa den «Databasen er ikke oppdatert» om nesten alt.
- Databasetestene gir ikke lenger `service_role` tilgang av seg selv, som i et nytt Supabase-prosjekt, og sjekker at service-nøkkelen kan lese og skrive det påminnelsen trenger, men ikke slette.
- Nye tester i `scripts/rest.test.mjs` for adressen og feilmeldingene.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor. Filen virker også med 1.6.0.

## 1.6.0 – 2026-12-05

Første runde med tiltak fra `CODE_REVIEW.md` og `PRODUCT_ANALYSIS.md`: tryggere drift, universell utforming, tydeligere skjermer for barnet, en ny Godkjenn-skjerm med takk, og en roligere foreldrevisning.

Sikkerhet og drift:

- Påminnelsen skriver ikke lenger barnas navn eller hvorfor de fikk eller ikke fikk varsel, i loggen i GitHub Actions. Loggen er offentlig fordi repoet er offentlig. Nå står bare antall: sendt, testvarsler, ikke nå og feilet (SEC-04).
- Mangler `SUPABASE_URL` eller `SUPABASE_SERVICE_ROLE_KEY`, feiler den planlagte påminnelsen med rødt i stedet for å avslutte stille. En manuell kjøring gir fortsatt bare et gult varsel (OPS-01). Hemmelighetene må legges inn i GitHub for at påminnelsen skal gå.
- Sanntid lytter bare på familien som er åpen. `allowed_emails`, `members` og `settings` er tatt ut av sanntid, fordi en sletting der sendte e-posten til alle som lyttet, også i andre familier (SEC-01).
- En godkjenning lagrer utbetalingen før uken og oppgavene. Feiler noe midt i, mangler ikke utbetalingen, og den lagres ikke to ganger (DATA-02, delvis. En samlet funksjon i databasen kommer senere).
- En ødelagt verdi i listen over feiringer barnet har sett, stopper ikke lenger innloggingen. Avhuking av en oppgave som er borte etter en omlasting, gir ingen feil. «Slett plikt» spør først (CODE-02).
- Den overflødige indeksen `members_user` er fjernet (INFO-02).
- `actions/checkout` og `actions/setup-node` er låst til en bestemt commit i alle arbeidsflytene. Påminnelsen har bare `contents: read`. Publiseringen kjører nå også databasetestene. `upload-pages-artifact` og `deploy-pages` står fortsatt på `@v3` og `@v4`, fordi SHA-ene ikke kunne sjekkes (CI-01, TEST-01, delvis).

Universell utforming:

- Fokus blir på samme knapp eller felt etter hver handling. Før havnet tastatur og skjermleser øverst på siden (A11Y-01).
- Knapper med hvit tekst er mørkere korall (`#c23f26`, kontrast 5,2:1). Fokusrammen har samme farge. «Venter» og andre piller er lettere å lese (A11Y-02).
- Feilmeldinger leses opp med en gang (`role="alert"`), andre meldinger høflig (`role="status"`). Aktiv fane er merket for skjermleser, og innholdet ligger i `<main>` (A11Y-03).
- Hjelpetekst og undertekst er minst 16 px på barnets sider.
- Feiringen er en dialog med fokus på «Hurra».

Barnets skjermer:

- Én fugl i toppen, ikke to.
- Fremdriften viser kroner: «150 av 370 kr» og «2 av 7 gjort». Stolpen fylles etter kroner.
- Ukesbanneret viser siste dag for å sende inn: «Siste dag i dag», «Siste dag i morgen» eller «Siste dag fredag, om 2 dager». Når uken er sendt inn, står det det.
- Er noe ikke huket av, sier knappen «Send inn 2 av 7 · 150 kr» og «5 oppgaver blir stengt og gir 0 kr». Er alt huket av, står det «Fullfør uke · 370 kr» som før. Regelen er den samme.
- «Venter», «Sendt inn», «Venter på svar» og «Ikke betalt» er blå, ikke røde. Rødt betyr «ikke gjort» eller «send tilbake».
- Meg har fuglen og neste antrekk øverst, så lommeboken, reiret, utbetalingene og påminnelsen. Før første hele uke står «Første hele uke gir fuglen et nytt antrekk: Sløyfe.» i stedet for «0 uker på rad, ingen hel uke». Reiret har en tekst om hva det betyr, og «tomt reir» er borte. Innloggingen og «Logg ut» står nederst.
- Oppdrag viser tre eksempler før det første anbudet.
- Forklaringen bak «?» ved «Slik virker uken» sier hva som skjer med det som er huket av, hvis uken går ut uten innsending.

Ny regel, som et valg per familie (P-10):

- Mer → Familien har avkrysningen **Ved ukeslutt: send inn det som er huket av**. Den er av som standard, og da gjelder regelen som før: går uken ut uten Fullfør uke, gir alt 0 kr.
- Med valget på sendes det som er huket av, med alle punktene, inn av seg selv dagen etter siste dag, som om barnet trykket Fullfør uke på siste dag. Det teller for uker på rad når det blir godkjent. Det som ikke er huket av, blir «ikke gjort» som før.
- Regelen står både i `js/logic.js` (`forfeitOpen`) og i `maintain_periods` i `supabase/schema.sql`. Påminnelsen i GitHub Actions kaller `maintain_periods`, så innsendingen skjer selv om ingen åpner appen. Det sendes ikke eget varsel om den.
- Valget lagres i `families.auto_submit`. Bare en forelder kan endre det.
- «Send testvarsel» lagrer Varsler-skjemaet, der knappen står, så et nytt emne er med i testen.

Godkjenning og takk:

- Godkjenn har én rad per oppgave med punktene barnet huket av, for eksempel «3 av 3 punkter». Alt er godkjent som standard. «Send tilbake» står på raden og sender bare den oppgaven, med en beskjed til akkurat den. Når uken er over, heter knappen «Avvis».
- Knappen sier hvor mange og hvor mye: «Godkjenn 7 · 420 kr», og under står bonusen og hvem som betaler. Har du skrevet en beskjed på en rad uten å sende den, spør appen før alt godkjennes.
- Under ligger «Å betale», for eksempel «Nils betaler 420 kr», med «Marker som betalt».
- Forelderen kan skrive en kort takk, høyst 200 tegn. Den lagres på utbetalingen (`payouts.thanks`) og står i feiringen hos barnet. Takken står ikke i ntfy-varselet.
- Feiringen «Godkjent! Du fikk X kr.» vises neste gang barnet åpner appen innen sju dager, ikke bare innen 18 timer. Den vises én gang per utbetaling. Med en takk blir den stående til barnet trykker «Hurra». Den virker også i prøvemodus når du bytter til barnet.

Foreldrevisningen:

- Toppen har familiens navn og ett kort per barn: hos dere eller ikke, siste dag, hvor mange som er gjort, hva som venter og hva barnet har til gode. Med flere barn velger du barnet ved å trykke på kortet. Innloggingslinjen er flyttet til Mer → Konto og personvern.
- Oppgavelisten har ikke lenger ↑, ↓ og «En gang til» på hver rad. Pilene ligger bak «Endre rekkefølge», som hos barnet. Hver rad har en blyant, og merkelapper for Felles, Eget område og valggruppe.
- «Lag en kopi» står i oppgaveskjemaet. Kopien åpnes, så den kan endres med en gang.
- Oppgaveskjemaet har navn, beløp, hvem og «ferdig når» øverst. Ikon, forklaring, bilde, eget område og valggruppe ligger under «Flere valg». Den står åpen når oppgaven har noe av det. Bonusen ligger under «Flere valg» i barneskjemaet.
- Mer er delt i Familien, Barna, Varsler og Konto og personvern. Varsler sier hvem som får varsler, og ntfy-emnene ligger under «Avansert». Konto og personvern sier hvilke tjenester appen bruker.
- Prøvemodus er en smal stripe: «Prøvemodus · lagres bare her», med rollebytte.

Annet:

- Dokumentasjonen er gjennomgått mot koden. README nevner innlogging med kode, «Avvis», ukeslutt, at kontoene står under Mer → Konto og personvern, og hvilken nøkkel `SUPABASE_SERVICE_ROLE_KEY` skal ha. `docs/arkitektur.md` har `adults` med i `guard_family` og riktig barneoppslag i `child_action`. «Byggestein» er rettet til «byggesteg».
- `PRODUCT_ANALYSIS.md` er rettet. Den sa at ingenting skjer i appen når uken godkjennes, men feiringen fantes allerede innen 18 timer. `CODE_REVIEW.md` viser hva som er rettet.
- Nye tester: forhåndsvisningen av godkjenningen, takken, å sende én oppgave tilbake mens resten godkjennes, at utbetalingen lagres før uken, og innsending ved ukeslutt med og uten valget. Databasetestene sjekker takken, at en for lang takk avvises, at den står etter at `schema.sql` er kjørt på nytt, hvilke tabeller som er i sanntid, at `members_user` er borte, og ukeslutt med og uten `auto_submit` (`07-ukeslutt.sql`).
- Hurtigbufferen er `fugl-v18`, og skriptene hentes som `?v=18`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor før merge (filen virker også med 1.5.0), for kolonnene `payouts.thanks` og `families.auto_submit`, den nye `maintain_periods` og endringene i sanntid. Har du kjørt den tidligere for 1.6.0, må den kjøres én gang til. Til det er gjort, gir det feilmelding å lagre en takk, og å lagre Familien eller Varsler under Mer.

## 1.5.0 – 2026-12-04

Hver familie har sine egne voksne og sitt eget navn. For Mamma og Nils ser appen lik ut.

- Ny tabell `adults` med de voksne i familien: navn, ntfy-emne og rekkefølge. Første gang `schema.sql` kjøres, blir Nils og Mamma de voksne i familien `f-1`, med emnene de hadde.
- Under Mer → Familien kan en forelder endre familiens navn og de voksne, legge til en voksen og fjerne en. En voksen som står på en utbetaling eller er valgt som betaler for et barn, kan ikke fjernes. Familien har alltid minst én voksen.
- Hvem som betaler, velges blant familiens voksne: alltid én av dem, eller etter tur med en av dem først. Med to voksne er det annenhver uke som før. Betaleren for én uke under Uker velges også blant dem. Databasen godtar en hvilken som helst voksen som betaler.
- Familiens navn står der det før sto «Mamma og Nils», for eksempel «Fugl er hos Mamma og Nils denne uken» og teksten om når et oppdrag kommer.
- Varsler og påminnelser går til de voksnes emner. Utbetalingsvarselet går til den som skal betale.
- Emnene i `families.ntfy_nils` og `ntfy_mor` brukes ikke lenger.
- Nye tester for betaleren, de voksne og familiens navn. Databasetestene sjekker hvem som kan lese og endre de voksne, at de holder seg i sin familie, og at Nils og Mamma blir de voksne ved migreringen.
- Hurtigbufferen er `fugl-v17`, og skriptene hentes som `?v=17`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor etter merge. Til det er gjort, sier appen at databasen ikke er oppdatert, og påminnelsen feiler.

## 1.4.0 – 2026-12-04

Databasen kan ha flere familier. Appen ser lik ut for Mamma og Nils.

- Ny tabell `families`. Alt som fantes, blir familien «Mamma og Nils» (`f-1`) første gang `schema.sql` kjøres. Påminnelsen og emnene til Mamma og Nils flyttes fra `settings` til familien.
- Alle tabellene med familiens data har `family_id`. En forelder ser og endrer bare sin egen familie, og et barn ser bare seg selv i sin familie. Felles oppgaver og plikter gjelder bare barna i samme familie.
- En konto kan være med i flere familier, for eksempel et barn med to hjem. Samme e-post kan stå i familielisten til flere familier. `members` har én rad per konto og familie, med barnet kontoen hører til.
- Ny vakt i databasen, `guard_family`. Den holder hver rad i én familie, sjekker at det raden peker på er i samme familie, og krever at nye uker, oppgaver i uken, utbetalinger og avhukede plikter har id-en appen lager. Da kan ingen familie ta en id den andre familien kommer til å bruke.
- Appen åpner én familie og leser, lagrer og sletter bare i den. Barnet sier hvilket barn det er når det huker av og velger påminnelse. Å bytte familie og lage en ny familie i appen kommer i neste versjon. Til da lages en ny familie i SQL Editor (se README).
- Påminnelsen går gjennom hver familie for seg.
- `docs/diagnose.sql` viser familiene og hvilke familier hver konto er med i.
- Nye tester: `06-familier.sql` med to familier, og at migreringen fra 1.0.12 gir familien `f-1`. JS-testene sjekker at familien følger med i alt som leses, lagres og slettes.
- Hurtigbufferen er `fugl-v16`, og skriptene hentes som `?v=16`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor etter merge. Til det er gjort, sier appen at databasen ikke er oppdatert, og ingenting lagres. Påminnelsen feiler også til da.

## 1.3.0 – 2026-12-04

Ny design for listen, ikoner og en lommebok.

- Barnets liste er kortere. Hver oppgave er én rad med ikon, navn og beløp. Trykk på raden, så folder punktene i «ferdig når», «Slik gjør du det» og «Velg bort» seg ut. En beskjed fra en forelder står alltid synlig.
- Øverst i listen står «2 av 7 gjort», med en stolpe som fylles.
- Pilene opp og ned ligger bak knappen «Endre rekkefølge». Der er avhukingen skjult, så barnet ikke huker av ved et uhell. «Ferdig» går tilbake til listen.
- En valggruppe vises som korte rader med «Velg». Det som venter eller er godkjent, viser beløpet under navnet.
- Hver oppgave har et ikon. Foreldrene velger det i skjemaet for oppgaven, eller lar det stå på «Auto». Da gjetter appen ut fra navnet, for eksempel et badekar for «Vask badet oppe» og en tallerken for oppvask. Et oppdrag barnet har foreslått, har en lyspære. Ikonet står også i forelderens liste.
- Lommebok under Meg og Penger. Et stort tall viser hva barnet har til gode. Under det står hva det har tjent denne uken (eller forrige uke), i måneden og totalt, hva som er utbetalt, og hva som venter på godkjenning.
- Barnet ser de 10 siste utbetalingene under Meg, med uke, bonus og om de er betalt.
- Lange forklaringer ligger bak en «?» ved overskriften: «Nytt anbud» og «Slik virker uken» hos barnet, og Oppgaver, Hverdagsplikter, Ukeplan, Barna, Varsling med ntfy og Kontoer hos forelderen. Det som gjelder uken nå, står fortsatt synlig, for eksempel «3 oppgaver er ikke huket av ennå». Kortet «Slik virker oppdrag» er flyttet inn bak «?» ved «Nytt anbud». Tekst som er skrevet i et skjema, blir stående når «?» trykkes.
- Bildet i oppgaveskjemaet velges med en egen knapp, «Velg bilde», i stedet for nettleserens filvelger. Med et bilde står det «Bytt bilde», og «Fjern bildet» vises bare da. Bildet er høyst 260 piksler høyt i skjemaet.
- Ny kolonne `chores.icon`. Tom betyr at appen gjetter.
- Nye tester for ikonene, lommeboken og at ikonet kommer likt tilbake fra databasen. Databasetestene sjekker at ikonet lagres, at et for langt ikon avvises, og at det står etter at `schema.sql` er kjørt på nytt.
- Hurtigbufferen er `fugl-v15`, og skriptene hentes som `?v=15`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor etter merge, for kolonnen `chores.icon`. Til det er gjort, feiler lagring av en oppgave med beskjeden om at databasen ikke er oppdatert. Avhuking og godkjenning virker som før.

## 1.2.1 – 2026-12-04

Rettet etter code review.

- Appen leser nå alle radene i databasen, side for side. Før fikk den bare de første 1000 radene i hver tabell uten å si fra. Med flere barn kunne det skje etter et halvt år. Manglende rader kunne da bli laget på nytt og overskrive det barnet hadde huket av. Påminnelsen leser også side for side.
- En felles oppgave kunne bli huket av hos to søsken og betalt to ganger, hvis en forelder fjernet et punkt i «ferdig når» som begge hadde igjen. Nå får bare det ene barnet den.
- Antallet i en valggruppe er det samme i appen og i databasen. Før kunne appen kreve 2 valg mens databasen stoppet barnet etter 1, og da ble uken aldri hel. Tallet en forelder lagrer, gjelder nå hele gruppen.
- Et nytt barn med første uke i fortiden får ikke lenger en historikk full av uker med «ikke gjort». Uker som er over, lages ikke i ettertid. Det samme gjelder når startdatoen flyttes.
- Kommer det en ny versjon av appen mens noe er skrevet, for eksempel et anbud, lastes siden ikke på nytt, og teksten blir stående. Det samme gjelder når nye data kommer fra databasen.
- Feiler lagringen når appen åpnes, vises listen med feilen, ikke skjermen som sier at kontoen ikke har tilgang.
- Appen spør før en konto fjernes. En forelder kan ikke fjerne sin egen konto eller gjøre den til en barnekonto. Databasen stopper det også (`guard_own_account`), så familien alltid har minst én forelder.
- Listen lastes på nytt når appen kommer tilbake i forgrunnen, og når datoen skifter. En ny uke kommer da fra databasen og lagres, ikke bare på skjermen.
- Uten nett får et skript eller stilark som mangler, ikke lenger forsiden i stedet.
- Nye tester: lesing i sider, valggrupper, felles oppgaver, nye barn med gamle datoer, og databasetesten `05-kontoer.sql`.
- Hurtigbufferen er `fugl-v14`, og skriptene hentes som `?v=14`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor etter merge, for vakten på kontoene. Appen virker også før det.

## 1.2.0 – 2026-12-04

- Barna kan lage egne oppdrag. Under den nye fanen Oppdrag skriver barnet hva det vil fikse, hva problemet er, hvordan det vil løse det og hva det vil ha for det. Det er et anbud.
- Foreldrene svarer under Godkjenn: godkjenn prisen, send et motbud med en annen pris, eller avslå med en kort beskjed. Prikken på Godkjenn teller også anbud.
- Et motbud må barnet si ja til før oppdraget starter. Sier barnet nei takk, er anbudet trukket. Prikken på Oppdrag viser motbud som venter.
- Et godkjent oppdrag blir en ekstra oppgave i barnets liste, merket «Ditt oppdrag». Den kommer med en gang hvis barnet er hos Mamma og Nils og uken ikke er sendt inn, ellers når neste uke starter.
- Oppdraget sendes inn med Fullfør uke, godkjennes som de andre oppgavene, gir det avtalte beløpet og teller mot bonusen.
- Et oppdrag gjør ikke uken hel. Blir det ikke gjort, gir det 0 kr, men streaken brytes ikke. Det kommer ikke tilbake neste uke.
- Et barn kan ha 5 anbud som venter på svar, og kan trekke et anbud som venter. En forelder kan avlyse et godkjent oppdrag til det er sendt inn.
- Varsler: foreldrene får beskjed om nye anbud og om svar på motbud. Barnet får beskjed når foreldrene godkjenner, gir motbud, avslår eller avlyser. Varselet til barnet sendes først når svaret er lagret.
- Ny tabell `missions` og kolonnen `chore_instances.mission_id`. Barnet ser bare sine egne anbud og lager dem med `child_action`. En forelder kan svare, men ikke endre teksten eller prisen. Et svar fra en gammel skjerm, for eksempel etter at barnet har trukket anbudet, blir avvist.
- Ny databasetest `04-oppdrag.sql`. Tilgangstesten sjekker også at ingen innlogget bruker kan kalle de interne funksjonene.
- Hurtigbufferen er `fugl-v13`, og skriptene hentes som `?v=13`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor rett etter at denne versjonen er merget. Til det er gjort, sier appen at databasen ikke er oppdatert.

## 1.1.0 – 2026-12-04

- En familie kan ha flere barn. Hvert barn har navn, egen ukeplan, egen bonus, hvem som betaler, egen påminnelse og eget ntfy-emne. Legg til et barn under Mer → Barna.
- En oppgave er for ett barn eller felles. Velg det under «Hvem gjør den?». En felles oppgave står hos alle barna som har uke. Barnet som huker den av først, tar den og får pengene, og den forsvinner fra søsknenes liste. Fjernes haken igjen, kommer den tilbake hos søsknene, så lenge uken deres ikke er sendt inn eller over.
- En felles oppgave kan ikke være eget område eller ligge i en valggruppe.
- En hverdagsplikt er for ett barn eller for alle barna. Hvert barn huker av sine egne.
- Barna ser bare sine egne oppgaver, uker, plikter og penger. Databasen sørger for det, ikke bare appen. Et barn ser heller ikke lenger familiens e-postadresser, bare sin egen konto.
- Foreldrene velger barnet øverst i Oppgaver, Penger og Uker. Godkjenn viser det som venter fra alle barna, med navn. Under Uker står det «Tatt av {navn}» på en felles oppgave et søsken tok.
- Barnet ser «Hei» og sitt eget navn. Foreldrene ser «Se {navn}s side».
- Under Mer heter familielisten nå Kontoer. En barnekonto kobles til et barn. En barnekonto uten barn får beskjed om at en forelder må koble den.
- Påminnelsen sendes for hvert barn, til barnets emne og foreldrenes, én gang per barn per dag.
- Varslene om innsending, godkjenning og tilbakesending bruker barnets navn og barnets emne.
- Alt som fantes, blir barnet Fugl: ukeplan, bonus, betaler, Fugls påminnelse og Fugls emne, og alle oppgaver, plikter, uker, godkjenninger og utbetalinger. Ukene får ny id med barnet foran, for eksempel `fugl_2026-11-27`. Utbetalingene beholder sin id og følger med.
- En gammel utgave av appen i hurtigbufferen blir avvist av databasen i stedet for å lage uker uten barn. Appen sier fra hvis databasen ikke er oppdatert.
- Rettet: barnet så aldri beskjeden «Fra en forelder» når en oppgave ble sendt tilbake, og aldri «Du fikk bonusen». Med valggrupper kunne barnets side slutte å vise listen.
- Rettet: barnet fikk meldingen «Bare en forelder kan lagre beløp og oppgaver» etter hver avhuking i skyen, selv om avhukingen var lagret.
- Rettet: to oppgaver eller plikter som ble laget i samme millisekund, fikk samme id.
- Databasetestene sjekker to barn, felles oppgaver og at søsken ikke ser hverandres data. En ny test oppgraderer en database fra 1.0.12 og sjekker at alt blir Fugls. Testene avhenger ikke lenger av datoen. Før ville én av dem feilet 5.–10. desember.
- Hurtigbufferen er `fugl-v12`, og skriptene hentes som `?v=12`.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor rett etter at denne versjonen er merget. Til det er gjort, sier appen at databasen ikke er oppdatert.

## 1.0.12 – 2026-12-04

- Ingen kan lenger kalle vedlikeholdet av ukene (`maintain_periods`) uten å være logget inn. Før kunne hvem som helst med den offentlige nøkkelen gjøre det. Det kunne bare utløse det samme vedlikeholdet som appen gjør selv, ikke lese familiens data, men det skal ikke være mulig.
- Ingen databasefunksjon kan kalles uten innlogging. Postgres og Supabase gir det som standard, og `schema.sql` tar det bort.
- Påminnelsen sendes fra timen som er valgt og inntil to timer etter, hvis GitHub er sent ute. Før måtte GitHub treffe akkurat den timen eller timen etter.
- Påminnelsen kommer aldri etter midnatt. Med klokken 23 kunne den før komme igjen like over midnatt.
- Oppdraget «Påminnelse» kjører 17 og 47 minutter over hver time i stedet for én gang på hel time. To kjøringer går aldri samtidig.
- Mangler `SUPABASE_URL` eller `SUPABASE_SERVICE_ROLE_KEY` i GitHub, får kjøringen et gult varsel som sier det.
- Databasetester: `npm run test:db` kjører `supabase/schema.sql` i en tom Postgres og sjekker hva anon, en fremmed, en ubekreftet konto, forelder, barn og service-nøkkelen kan gjøre. Den sjekker også at data overlever når filen kjøres på nytt.
- Testene kjører i GitHub Actions ved push og i pull requests. Publiseringen stopper hvis `npm test` feiler.
- Å kjøre `schema.sql` på nytt legger ikke lenger tilbake standardoppgaver eller eksempeladresser (`bytt-ut-…@gmail.com`) som er slettet. De legges bare inn første gang. Utbetalinger, uker og godkjenninger ble aldri endret av filen, og testene sjekker nå det.
- `schema.sql` må kjøres på nytt i Supabase → SQL Editor etter denne versjonen.

## 1.0.11 – 2026-12-04

- Setningen «På iPhone-hjemskjermen bruker du e-postkoden. Den logges inn her i appen.» er fjernet fra innloggingssiden.
- Forklaringen under Google-knappen vises bare på iPhone og iPad når appen er åpnet fra hjemskjermen. Den sier: «På iPhone kan Google åpne Safari, og da blir du ikke logget inn her. Bruk koden fra e-posten.» Android, PC og Safari viser ingen forklaring.
- Hurtigbufferen er `fugl-v11`, og skriptene hentes som `?v=11`.

## 1.0.10 – 2026-12-04

- Appen heter Fugleappen. Navnet står i fanen i nettleseren, under ikonet på hjemskjermen, øverst på innloggingssiden, i veiledningen for hjemskjermen og i testvarselet. «Hei, Fugl» og «Se Fugls side» handler om Fugl og er uendret.
- Repoet og adressen heter fortsatt `fugl-arbeidsliste`.
- Hurtigbufferen er `fugl-v10`, og skriptene hentes som `?v=10`.

## 1.0.9 – 2026-12-04

- «Logg inn med Google» er en stor hvit knapp med Googles G, like bred og høy som «Send kode». En linje med «eller» skiller den fra innlogging med kode.
- E-postfeltet på innloggingssiden ligger ikke lenger helt inntil «Send kode».
- Innloggingssiden viser app-ikonet, fuglen med listen, med samme avrundede hjørner som på hjemskjermen. Trykk på ikonet sier fortsatt «Du er en fugl!». Ikonet ligger i hurtigbufferen.
- Snakkeboblen «Du er en fugl!» har fått vanlig linjehøyde. Før lå pilen oppå teksten.
- Avkrysningsboksene under Godkjenn og «Eget område» i oppgaveredigeringen er vanlige små bokser. Før fikk de feltbredde og presset teksten inn i en smal stripe.
- «Lag» står ved siden av ntfy-feltene under Mer, og «Legg til» brytes ikke over to linjer.
- Beløpsmerket i foreldrenes oppgaveliste blir ikke lenger strukket når navnet går over to linjer.
- Menyene i «Påminn meg» har samme stil som de andre feltene.
- Den grå «Fullfør uke» har lesbar tekst og sier «Huk av det du har gjort». Når ingen oppgaver er åpne lenger, vises knappen ikke.
- Hurtigbufferen er `fugl-v9`, og skriptene hentes som `?v=9`.

## 1.0.8 – 2026-12-04

- Åpnes siden i Safari på iPhone eller iPad, står «Legg appen på Hjem-skjerm» på innloggingssiden, under Meg og under Mer. Den åpner en kort veiledning, og minner om at innloggingen må skje fra ikonet.
- I Chrome og Edge kommer knappen «Installer app» når nettleseren tilbyr installasjon.
- Valget er skjult når appen er åpnet fra hjemskjermen.
- Hurtigbufferen er `fugl-v8`, og skriptene hentes som `?v=8`.

## 1.0.7 – 2026-12-04

- Bare publiseringsjobben i `pages.yml` har `pages: write` og `id-token: write`. Opplastingsjobben kan bare lese koden.
- Steget `configure-pages` er fjernet. Ingenting brukte det.
- README nevner ikke lenger Jekyll-oppdraget, som ble fjernet i 1.0.4. README og AGENTS.md sier hva du gjør hvis publiseringen ikke finner artifacten.
- Forklaringen under 1.0.6 er rettet.

## 1.0.6 – 2026-12-02

- GitHub Pages lastes opp i en egen jobb før publisering. GitHubs liste over artifacts kan henge litt etter opplastingen. Én kjøring publiserte i samme jobb ett sekund etter opplastingen og fant 0 artifacts. Med to jobber går det lenger tid, så det skjer mye sjeldnere. Skjer det likevel, holder det å kjøre den feilede jobben på nytt.

## 1.0.5 – 2026-12-02

- Setningen om at hverdagsplikter ikke gir penger er tatt bort fra Fugls fane Meg. Foreldrenes tekst er uendret.
- Fugls forside viser igjen toppen med ikon, «Hei, Fugl» og fuglen. Trykk på fuglen sier «Du er en fugl!». Under det er det fortsatt ukesbanner og gjøremål.
- Hurtigbufferen er `fugl-v7`, så iPhone henter den nye siden.

## 1.0.4 – 2026-12-02

- Alle skriptene, også `storage.js`, hentes som `?v=5` og med `cache: no-cache`. Hurtigbufferen er `fugl-v5`. Offline bruker fortsatt den lagrede kopien.
- Et Supabase-svar med 0 rader, et delvis svar, eller `null` der beløpet skulle være, vises som feil med oppgavens navn. 0 kr godtas ikke som tomt svar.
- Lagringen sammenligner med et øyeblikksbilde tatt før endringen. Ellers kan diffen bli tom, ingenting sendes, og appen sier likevel «Lagret.».
- Før skriving sjekkes `member_role()`. Den kan være tom selv om `members.role` sier parent, og da treffer oppdateringen 0 rader.
- Jekyll-oppdraget er fjernet. `docs/diagnose.sql` viser e-postene uten å skjule store bokstaver, og om `user_id` stemmer med `auth.users`.

## 1.0.3 – 2026-12-02

- Den publiserte siden kjørte fortsatt JavaScript fra før lagringssjekken. Der ble et Supabase-svar uten feil godtatt selv om ingen rad kom tilbake, så beløpet i `public.chores` kunne bli stående.
- Lagring krever nå at svaret inneholder raden, og at `amount_kr` i svaret er tallet som ble sendt. Hurtigbufferen er `fugl-v4`, og `index.html` henter skriptet med `?v=4` så den gamle workeren ikke serverer det.
- Jekyll-oppdraget publiserer ikke lenger. Det kjørte etter den statiske publiseringen og la ut en eldre utgave.
- `docs/diagnose.sql` viser om Google-e-posten ligger i familielisten som forelder, og hva `chores.amount_kr` er.

## 1.0.2 – 2026-12-02

- Barnets startside er bare ukesbanneret og gjøremålene. Streak, opptjent beløp, fuglen med antrekk og forklaringene ligger i fanen Meg.
- Fanene Oppgaver og Meg ligger fast nederst, så de vises uten å scrolle.
- Hurtigbufferen for hjemskjerm-appen er `fugl-v3`, så iPhone henter den nye siden.
- Endring av beløp må bekreftes av Supabase. Blir raden avvist, vises feilen sammen med hvem som er innlogget og hvilken rolle. Ugyldig beløp lagres ikke.
- Appen viser «Innlogget som … · Forelder/Fugl». Uten innlogging står det tydelig at det er prøvemodus, og at ingenting skrives til Supabase.
- Etter merge må hele `supabase/schema.sql` kjøres på nytt i Supabase → SQL Editor. GitHub Pages oppdaterer bare nettsiden, ikke databasen. `claim_membership` er definert bare én gang, så skriptet kan kjøres på nytt.
- En sletting som databasen filtrerer uten feilmelding, vises som feil hvis raden fortsatt ligger der.
- `claim_membership` returnerer `{ ok, message }` og sletter medlemsraden når e-posten ikke er bekreftet eller ikke står i familielisten. Slettingen blir stående. `member_role()` krever at e-posten fortsatt er i familielisten.
- Mislykket lagring viser det forrige beløpet igjen. «80 kr» godtas som 80. «80,5» gjør ikke det.
- `AGENTS.md`, `docs/arkitektur.md`, `CLAUDE.md`, `GEMINI.md` og `.github/copilot-instructions.md` beskriver hvordan appen er bygget.

## 1.0.1 – 2026-12-02

- Teksten under antrekket sier ikke lenger «Det gir ikke ekstra penger.»
- Trykk på fugleikonet eller maskoten viser en snakkeboble: «Du er en fugl!» Den forsvinner etter noen sekunder, eller ved nytt trykk.
- Barnevisningen viser ikke etiketten «Fuglen» ved ikonet. Ikonet og maskoten er der fortsatt.
- Den første uken hos Mamma og Nils er flyttet. Deretter annenhver uke som før.
- Barnets startside viser gjøremålene. Streak, penger, antrekk og forklaringer ligger i fanen Meg.

## 1.0.0 – 2026-12-02

Første versjon av Fugls oppgaver.

- Mobil side på norsk, med fuglelogo, PWA-oppsett og publisering til GitHub Pages.
- Fugls visning med store avhukinger, forklaring, «ferdig når», eget område og «velg X av Y».
- Foreldre kan legge til, endre, slette og flytte oppgaver og hverdagsplikter fra telefonen.
- Hver oppgave har sitt eget beløp. Standard er 80, 70 og 50 kr. Hun tjener bare det en forelder godkjenner.
- Bonus når et valgt antall oppgaver er godkjent i uken. Standard er 50 kr ved 3 oppgaver. Ingen pengebonus for uker på rad.
- Synlig teller for uker på rad, uten penger. Fuglen får nye antrekk etter hele uker, og reiret fylles med mynter.
- Fullfør uke sender inn og stenger uken. Uferdige oppgaver gir ingen penger og flyttes ikke til neste uke. Neste uke starter med en ny liste. En uke som tar slutt uten innsending, stenges på samme måte.
- Forelder godkjenner eller sender tilbake med én beskjed. Etter fristen gir tilbakesending ingen penger.
- Utbetaling varsles til den som skal betale, via ntfy. Foreldre ser ubetalt beløp og kan markere som betalt.
- Påminnelse midt i uken. Fugl kan velge sin egen dag og tid. Standard er tirsdag klokken 18.
- Google-innlogging for Fugl, Mamma og Nils, med tillatte e-poster og RLS. Prøvemodus med localStorage når Supabase ikke er satt opp.
- Uken omtales som hos Mamma og Nils. Maskoten heter fuglen, ikke kyllingen.
- Standarduken har sju oppgaver: bad, gang, oppvask to ganger, brette klær to ganger, og hjelp til middag. Like navn vises som (1/2) og (2/2). Forelder kan trykke «En gang til».
- Fugl lagrer via egne databasehandlinger, ikke ved å skrive hele historikken. Fjernet familiemedlem mister tilgangen. Ubekreftet e-post blir ikke medlem.
- Innlogging fra hjemskjerm-ikonet kan gjøres med engangskode på e-post. Forelder lagrer bare det som er endret. Påminnelsen skriver ikke over andres data.
- Innsendt uke fryser kravene til streaken. Fullfør uke spør før uferdige oppgaver stenges. Forhåndsvisningen til forelder lagrer ingenting.
- Supabase er koblet på med publishable-nøkkelen. Klienten er `@supabase/supabase-js` 2.120.0, som godtar både `sb_publishable_...` og eldre anon-nøkkel.
- Ukeplan annenhver uke, fredag til fredag. Kan endres i appen.
