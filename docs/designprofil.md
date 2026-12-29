# Designprofil for KryssAv

Gjelder fra 1.17.0. Målet er at et barn raskt finner neste oppgave og krysser den av, og at en forelder raskt ser hva som gjenstår. Mobil og nettbrett kommer først.

## Hvor det styres

| Hva | Hvor |
| --- | --- |
| Farger, skrift, avstander, hjørner, skygger og treffområde | `:root` øverst i `css/app.css` |
| Skriften DM Sans | `fonts/` med lisensen i `fonts/OFL.txt`, og `@font-face` øverst i `css/app.css` |
| Fargen i statuslinjen og bak appen når den starter | `theme-color` i `index.html` og `personvern.html`, `theme_color` og `background_color` i `manifest.webmanifest` |
| Logoene | `icons/logo-liggende.png` og `icons/logo-staende.png` |
| Ikonene på hjemskjermen og i fanen | `icons/icon-*.png`, `icons/apple-touch-icon.png` og `icons/favicon-*.png` |
| Fuglen og antrekkene | `js/bird.js` |

Resten av `css/app.css` bruker bare tokenene. Skal en farge endres, endrer du tokenet, ikke hver regel.

## Farger

Merkefargene står i `--kv-*`. Komponentene bruker de semantiske tokenene `--color-*`, som peker på merkefargene eller har egne verdier.

| Token | Verdi | Brukes til | Kontrast |
| --- | --- | --- | --- |
| `--kv-petrol`, `--color-primary` | `#073F3C` | Primærknapper, aktiv fane, valgt barn, avkrysning, fokusramme | Hvit tekst på petrol 11,8:1. Petrol på krem 11,1:1 |
| `--kv-petrol-hover`, `--color-primary-hover` | `#0E5C57` | Primærknapp under musepekeren | Hvit tekst 7,8:1 |
| `--kv-orange`, `--color-accent` | `#F5A623` | Små fremhevinger: «Neste», tellere på fanene, kanten på invitasjoner og prøvemodus | Blekk på oransje 7,1:1. Oransje er aldri tekst på lys bakgrunn (1,9:1) |
| `--kv-cream`, `--color-bg` | `#FAF8F2` | Bakgrunnen | |
| `--kv-ink`, `--color-text` | `#172E2D` | All hovedtekst | 13,5:1 på krem, 14,3:1 på hvitt |
| `--color-surface` | `#FFFFFF` | Kort, oppgaverader, felt man skriver i | |
| `--color-surface-muted` | `#F1EEE4` | Ikonboksen, beløpet, «Slik gjør du det», grå merkelapper | Blekk 12,4:1 |
| `--color-text-muted` | `#4D615F` | Sekundærtekst, datoer, undertekst | 6,2:1 på krem, 6,6:1 på hvitt, 5,5:1 på lys grønn |
| `--color-border` | `#E6E2D6` | Skillelinjer og kanten på kort. Bare pynt | |
| `--color-border-strong` | `#7B8B88` | Kanten på felt man skriver i | 3,4:1 på krem, 3,6:1 på hvitt |
| `--color-primary-soft` | `#E2ECE9` | Sekundærknapper, «?», valgt ikon | Petrol tekst 9,8:1 |
| `--color-accent-soft` | `#FCE9C4` | «Venter», prøvemodus, beskjeder, borte-uker, takken | Blekk 12:1 |
| `--color-done-bg` | `#E4EFDB` | Fullført oppgave, «Godkjent», det som gikk bra | Blekk 12,1:1, petrol 9,9:1 |
| `--color-danger` | `#B3261E` | Feil, knappen som sender en oppgave tilbake, «Ikke gjort» i rødt | 6,5:1 på hvitt |
| `--color-danger-bg` | `#FBE9E6` | Feilmeldinger | Feilfargen 5,6:1 |
| `--color-focus` | petrol | Fokusrammen, 3 px med 2 px luft | 11:1 på krem |
| `--color-check-border` | petrol | Kanten på en åpen avkrysning | 11:1 |

Regler:

- Oransje brukes sparsomt. Tekst på oransje er alltid blekk.
- Rødt er bare for feil og det som er sendt tilbake. «Venter» er lys oransje, ikke rødt.
- Fullført er lys grønn rad og hvit hake på petrol. Teksten er fortsatt blekk, uten gjennomstreking, så den er lett å lese.
- Plassholdertekst i felt er `#5E6E6B`, 5,4:1 på hvitt.

## Skrift

- DM Sans, vekt 400 til 700, med optisk størrelse. Fra 1.20.0 ligger skriften i `fonts/` (versjon 5.3.1 fra Fontsource, OFL) i to deler: latin, som har æ, ø og å, og latin-ext. `index.html` laster latin på forhånd (`preload`), og `@font-face` bruker `font-display: swap`. Før ble den lastet fra Google Fonts (PERF-11, PRIV-03).
- Reserve: `system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` (`--font-sans`).
- `personvern.html` laster ingen skrift fra Google og bruker reserven.

| Token | Størrelse | Brukes til |
| --- | --- | --- |
| `--text-2xl` | 1,6rem | `h1`, «Hei, {navn}» |
| `--text-xl` | 1,25rem | `h2`, ukeoverskriften når den står alene |
| `--text-lg` | 1,08rem | `h3`, oppgavenavn, antall i fremdriften |
| `--text-md` | 1rem | Brødtekst |
| `--text-sm` | 0,92rem | Merkelapper, prøvemodus |
| `--text-xs` | 0,875rem | Undertekst, 14 px (fra 1.23.5, før 0,82rem). På barnets sider er den minst 16 px |

Overskrifter og oppgavenavn er fete (700). Hierarkiet på barnets side er: hilsenen, så uken (hvem den er hos og datoene med siste dag), så oppgavenavnet, så linjen under med beløp og punkter.

## Avstander og hjørner

- Avstander i trinn på 4 px: `--space-1` (4) til `--space-6` (32). Overskrift og innhold står tett, med 4 til 8 px mellom.
- Hjørner: `--radius-sm` 8 px (avkrysningen), `--radius-md` 12 px (knapper og felt), `--radius-lg` 16 px (kort og rader), `--radius-xl` 20 px (dialoger), `--radius-pill` for merkelapper.
- Skygger er svake: `--shadow-sm` på kort og rader, `--shadow-md` på primærknapper og dialoger.
- `--tap` er 44 px, minste treffområde. Avkrysningen er 48 x 48 px.
- `--content-max` er 600 px, den største bredden på en oppgaverad på nettbrett.

Kort brukes for det som hører sammen, som en liste eller et skjema. Uken og fremdriften står rett på bakgrunnen, ikke i hvert sitt kort.

## Oppgaveraden

Oppgaveraden (`choreRow` i `js/render.js`, `.chore` i `css/app.css`) er mønsteret resten av appen følger.

- Til venstre står en knapp på 48 × 48 px (`.check`). Den åpner sjekklisten (`checklist`) eller krysser av en oppgave uten punkter (`toggle`). Boksen er 28 px med 2 px petrol kant.
- Til høyre for den resten av raden, en egen knapp når raden har punkter, forklaring eller bilde (`.row-main`, `data-action="expand"`). Den har ikonet, navnet, en linje under med beløpet først, og en liten pil i en lys sirkel.
- Navnet brytes mellom ord, ikke midt i («oppvaskma-skin»). Hver del av linjen under, som «50 kr per gang» og «0 av 2 ganger», holdes samlet, så linjen brytes ved «·». Under 360 px er ikonet 32 px, så «oppvaskmaskin» står på én linje på en iPhone SE.
- Samme oppgave flere ganger (fra 1.23.4): én rad med én boks per gang over hverandre til venstre (`.checks`). Raden blir lys grønn først når alle gangene er huket av.
- Punktene i en åpnet oppgave har en boks til venstre i samme stil som avkrysningen (28 px, 2 px petrol kant, hvit hake på petrol), og hele linjen er knappen. Før start vises «2 punkter», deretter «1 av 2 punkter». Hele ferdige rader samles under «Ferdig».
- Huket av: raden får klassen `checked` og lys grønn bakgrunn, og boksen får hvit hake på petrol.
- Innsendt og godkjent: samme hake, men ikke som knapp (`.check.is-static`, `aria-hidden`). Merkelappen «Venter» eller «Godkjent» sier det med ord. Fra 1.23.4 står merkelappen først på linjen under navnet, like stor som «Neste», så navnet får hele bredden.
- Ikke gjort: grå rad og en hvit merkelapp «Ikke gjort» under navnet.
- Neste: den første oppgaven i listen som ikke er huket av, får en liten oransje merkelapp «Neste». Ikke når uken er sendt inn, og ikke mens rekkefølgen endres.
- Skjermlesere: avkrysningen har `aria-pressed` og navnet «Ferdig: {oppgave}» eller «Ikke ferdig: {oppgave}», og på en rad med kopier «Ikke ferdig: {oppgave}, 1. gang». Punktene har `aria-pressed`. Detaljknappen har `aria-expanded`.
- Hverdagsplikter bruker samme rad. En plikt som er gjort, har klassen `done`.

## Andre komponenter

- Primærknapp (`.primary`): petrol med hvit tekst, 52 px høy, hele bredden.
- Sekundærknapp (`.ghost`, `.tiny-btn`): lys petrol med petrol tekst.
- Tekstknapp (`.text-btn`): petrol tekst med strek under, minst 44 px høy.
- Knapp som sletter (`.danger`): lys rød med rød tekst.
- Merkelapper (`.pill`, `.price`): `green` er godkjent, `wait` er lys oransje for det som venter, `coral` er rødt, `grey` er dempet.
- Kort (`.card`): hvitt, 1 px kant, 16 px hjørner.
- Beskjeder (`.note`): lys oransje. En feil (`role="alert"`) er lys rød med rød kant til venstre. Det som gikk bra (`.ok`), er lys grønt. En beskjed står der personen ser den. Svarer den på en knapp langt ned på siden, står den under knappen (`.note.placed`, fra 1.23.1), ikke øverst.
- Faner (`.dock`): hvit stripe nederst. Den aktive fanen er petrol med hvit tekst. Tellere er oransje med blekk. Fanene har et ikon på 24 px over navnet (`.dock.icons`, `.dock-icon`), tegnet med strek i `currentColor`, så det får samme farge som navnet: barnets fra 1.23.0, de voksnes fra 1.23.5 (`.dock.five`). Navnet står alltid, ikonet er bare hjelp. Hold navnene korte: på en iPhone SE har hver av barnets tre faner 92 px til tekst, og hver av de voksnes fem 61 px. Der er navnene 12 px, og «Oppgaver» bruker 58 px. Ellers er de 13 px. Hos de voksne står telleren på Godkjenn som et merke på ikonet (`.dot.badge`), så den ikke tar plass ved ordet. Fanene står fast nederst for både barnet (`.dock.two`) og de voksne (`.dock.five`, fra 1.23.5), også når siden er kort. `.app` har plass til dem nederst, og `scroll-padding-bottom` ruller et felt som får fokus, fri av dem.
- Barnets «Send inn»-knapp er lys (`.ghost.submit-early`) og ligger i listen midt i uken. Den blir mørk og fast over fanene først når uken er klar. Bare én ting om gangen skal ligge fast over innholdet.
- På Meg står barnets lommebok (`.child-wallet`) øverst med «Til utbetaling» og «Se mer». Vis «Til godkjenning» først når det bare er ventende arbeid. Skill ukens bonus fra beløpet til utbetaling. Sparemålet kommer rett under. Bruk sammenleggbare felt for «Lag sparemål», «Tidligere uker og betalinger» og «Vis eksempler» på Ekstra.
- Barnets uke (`.week-line`) er én dempet linje under hilsenen. Fremdriften viser antall først, kroner etterpå. Stolpen følger antall oppgaver. Ved delvis innsending har «Fortsett med oppgavene» fokus i dialogen.
- Et skjema barnet bruker sjelden, ligger bak en hovedknapp som sier hva den gjør, for eksempel «Foreslå noe nytt» under Ekstra (`.new-mission`, fra 1.23.3). Det barnet skal se eller svare på, står over knappen. Åpent skjema har «Avbryt» som tekstknapp under hovedknappen.
- Linjer som åpner mer (`summary`), for eksempel «Flere valg», «Hva appen lagrer», «Send tilbake» og ukene under Uker, er minst 44 px høye (fra 1.23.5). Fra 1.28.0 er «Flere valg» lukket, og en grå linje under (`.summary-sub`, 14 px) sier hva som er valgt. Ukene under Uker har datoene og en grå linje med statusen og tallene.
- Sletting i et skjema (`.text-btn.delete-link`) er en liten rød lenke under Lagre, ikke en like stor knapp (fra 1.28.0). Sletting av et helt barn eller hele familien har fortsatt en rød knapp bak en `<details>`.
- Beløp på en linje (`.status-kr`) brytes ikke over to linjer. Navnet til venstre brytes i stedet.
- Hvert felt har en synlig etikett over seg. Grå tekst i feltet er bare et eksempel, aldri den eneste forklaringen (fra 1.28.1). Et felt med en knapp, som «Ny voksen» med «Legg til» og en voksen med «Fjern», står med knappen på samme linje som feltet (`.add-row`). «Send tilbake» er en grå knapp (`--color-surface-muted`) uten pil (fra 1.24.1), så den ikke ser ut som en feil.
- Én hovedknapp per handling: på Godkjenn er det «Godkjenn N oppgaver» for uken. Under Penger er «Åpne Vipps» hovedknappen for hver utbetaling. Ved flere barn viser `.money-picker` ubetalt beløp samlet og per barn. Et anbud har tre lyse knapper (`.answer-actions`): «Godta forslag · 60 kr» på en hel linje, Foreslå pris og Avslå under. Det samme er en lenke som står alene på linjen (`a.tap-link`).
- Forelderens oppgaverader (`.edit-main`) deler ikke ord. Under 360 px bredde er blyanten borte, så «oppvaskmaskin» får plass. Hele raden er knappen. Feltet for en ny oppgave får hele linjen når det er trangt, og beløpet og «Legg til» står sammen under (`.add-tail`).
- Innstillinger (`details.settings`) samler det barnet sjelden trenger, nederst på Meg. Kortene inni mister ramme og skygge og skilles med en tynn linje. Overskriftene (`summary`) er minst 44 px høye.
- Mer er en meny (`.more-menu`, fra 1.26.0) med rader som ser ut som oppgaveradene, med en pil i stedet for blyanten. Linjen under navnet er dempet. Den røde linjen (`.warn-text`) var bare for varsler som manglet, og er borte fra 1.29.0.
- Nummererte steg (`.steps`) og feltet for emnet i ntfy (`.topic-field`) fra 1.27.0 er fjernet i 1.29.0 med ntfy. Trengs en veiledning i steg igjen, var det et tall i en petrol sirkel på 32 px, så en kort overskrift, en dempet setning og det som skal gjøres.
- Et valg mellom noen få skjemaer (`.way-choice`, fra 1.27.0): lyse knapper like brede på én linje, og den som er valgt, er petrol med hvit tekst (`aria-pressed="true"`). Bare skjemaet som er valgt, står åpent.
- Felt: hvite, 1,5 px kant i `--color-border-strong`, 44 px høye. Fokus gir petrol kant og fokusramme.
- Dialog (`.overlay`, `.celebrate`): mørk petrol bak, hvit boks med 20 px hjørner. Den mørke bakgrunnen dekker også fanene nederst (`z-index` 7, over `.dock.two` med 6).
- «?» ved en overskrift (`.help-btn`): rund, 44 × 44 px, lys petrol. Åpen er den petrol med hvit tekst.
- Paringstallet (`.pair-number`, fra 1.22.0): 2,6 rem, fet, tabelltall og 0,12 em mellom sifrene, i to grupper på tre («048 213»), så det er lett å lese opp. Under står «Venter på en voksen …» dempet (`.pair-wait`). Spørsmålet «Er dette familien din?» har teksten litt større (`.pair-question`), **Ja, det stemmer** som hovedknapp og **Nei** som lys knapp under. Fuglen er glad når familien vises.
- Boksen etter «Legg til» og etter «Koble til» (`.invite-share`, fra 1.22.0) har stiplet kant som koden for å bli med. **Del invitasjonen** er hovedknappen. **Kopier teksten** og **Send på e-post** er lyse knapper side om side, og hver på sin linje når de ikke får plass. Teksten brytes ikke inne i knappen. «Del» og «Fjern» i kontolisten står sammen til høyre (`.row-actions`).
- På forsiden står logoen, «100 % gratis · Ingen reklame · Ingen sporing», slagordet «Små oppgaver. Stor mestring.» og en kort forklaring over rollevalgene og knappen «Prøv uten konto». Ved siden av (på nettbrett og datamaskin) eller under (på mobil) står et dekorativt eksempelkort som viser barnevisningen med fuglen, oppgaver, sparemål og Vipps-oppgjør.
- «Slik fungerer KryssAv» vises åpent rett under høydepunktene som fem kort med dekorative linjeikoner.
- Installasjonsruten ligger under «Slik fungerer KryssAv» og over Personvern. Bruk `icons/icon-192.png` i 44 × 44 piksler, en kort enhetstilpasset overskrift og «Installer KryssAv» eller «Vis hvordan». «Ikke nå» vises bare på forsiden.
- Rollevalg på innloggingen (`.role-btn`, fra 1.21.0): hvitt kort med 2 px kant, 16 px hjørner og minst 76 px høyt. Overskriften er petrol og fet, undertittelen dempet, og en petrol «›» står til høyre. «Jeg er forelder» har petrol kant, «Jeg er barn» vanlig kant. Lys petrol når pekeren er over.
- Tilbake på innloggingen (`.login-back`): tekstknapp uten strek, «‹ Tilbake» eller «‹ Bruk en annen e-post», øverst til venstre i steget.
- «Ny i KryssAv?» (`.new-here`): dempet flate med 12 px hjørner under innloggingen for voksne.
- Feltet for koden fra e-posten (`#login-code`): stor skrift, sentrert, med luft mellom sifrene.
- Tomme tilstander: kort tekst i et kort eller rett på bakgrunnen, for eksempel «Ingen oppgaver denne uken».
- «Denne uken» hos forelderen (`weekOverview`): små rader med en liten boks, navnet, beløpet og status. Det som gjenstår, står først. Bare til å lese. Står øverst under Uker (fra 1.24.0).
- Forelderens oppgaveliste: like kopier er én rad. Linjen under navnet sier «2 ganger i uken · 50 kr per gang», og pillen til høyre har beløpet for hele uken. I skjemaet står «Kroner per gang» og «Ganger per uke» side om side (`.field-pair`), og under hverandre når det er trangt eller teksten er stor.

## Mobil og nettbrett

- Mobil: én kolonne, høyst 480 px bred.
- Nettbrett, fra 760 px: barnets Oppgaver og forelderens Oppgaver, Penger og Uker har to kolonner (`.split.two`). Til venstre står uken: hilsenen, ukebanneret og fremdriften hos barnet, og barna og «Se {navn}s side» hos forelderen. Til høyre står listen, høyst 600 px bred. «Send inn» står nederst i oppgavekolonnen. «Denne uken» står øverst i høyre kolonne under Uker. Oversikt viser to barnekort ved siden av hverandre ved flere barn, med inntil 880 px samlet bredde. De andre sidene er høyst 680 px brede.
- Rekkefølgen i HTML-en er den samme som på skjermen. Venstre kolonne kommer først.
- Grensen på 760 px står i `@media (min-width: 760px)` nederst i `css/app.css`. CSS-variabler virker ikke i media queries, så den må endres der.

## Logoene

Bruk bildefilene, ikke en ny tegning. Begge er petrol med oransje nebb og gjennomsiktig bakgrunn. Strekk dem aldri: sett bare høyden eller bare bredden.

| Fil | Størrelse | Brukes |
| --- | --- | --- |
| `icons/logo-liggende.png` | 557 x 120 | Toppen hos forelderen, 28 px høy på mobil og 34 px på nettbrett. Over overskriften i personvernerklæringen, 32 px |
| `icons/logo-staende.png` | 480 x 410 | Forsiden av innloggingen, 128 px bred (fra 1.21.0, før 180 px på mobil og 220 px på nettbrett) |

- Logoene er bilder, ikke knapper.
- Logoen hos forelderen har `alt="KryssAv"`, fordi appens navn ikke står noe annet sted der.
- Forsiden har synlig `<h1>` med slagordet, og logoen har `alt="KryssAv"`, så både navnet og hovedoverskriften leses opp én gang.
- Logoen i personvernerklæringen er pynt, med `alt=""`.
- Barnets side har ingen logo. Der står fuglen ved hilsenen, så det ikke blir to fugler øverst.

Begge filene er laget fra originalene med 6 px luft rundt, skalert med Lanczos og lagret med 64 farger.

## Ikonene på hjemskjermen

Fuglen fra den stående logoen, uten skrift, på krem bakgrunn. Skriften blir for liten i ikonstørrelse.

| Fil | Størrelse | Fuglen | Bakgrunn |
| --- | --- | --- | --- |
| `icon-192.png`, `icon-512.png` | 192, 512 | 74 % av bredden | Krem, hele flaten |
| `icon-maskable-192.png`, `icon-maskable-512.png` | 192, 512 | 60 %, inne i den trygge sirkelen på 80 % | Krem, hele flaten |
| `apple-touch-icon.png` | 180 | 72 % | Krem. iPhone runder hjørnene selv |
| `favicon-16.png`, `favicon-32.png`, `favicon-48.png` | 16, 32, 48 | 90 % | Krem firkant med runde hjørner, så fuglen synes også i en mørk fane |

Ikonene er sjekket i faktisk størrelse med sirkel (Android), avrundet firkant (iPhone) og på lys og mørk bakgrunn. Lager du dem på nytt, bruk den stående originalen, klipp bort skriften, sentrer fuglen etter omrisset og skaler ned med Lanczos.

## Fuglen

`birdMarkup` i `js/bird.js` tegner den samme fuglen som i logoen. Omrisset er sporet fra logoen i et felt på 200 x 140 og står i `BODY`. Øyet er krem, og glad fugl har en buet strek i stedet. Antrekkene (sløyfe på halen, lue, skjerf, krone og stjerner) er oransje med en mørkere oransje kant (`#C97F0A`). Flammen bruker de samme fargene. Capsen er blågrønn og halstørkleet er korallrødt. Garderoben har en stor forhåndsvisning over fire kategorier. Valg har tekst, ramme og avkrysning. Låste plagg kan prøves. Fuglen i toppen er pynt. På Meg har den store fuglen en knapp med navnet «Hils på …». Barnet ser neste plagg i et eget felt. Illustrasjonene har `aria-hidden`, og alle antrekk har tekst. Ved redusert bevegelse vises meldingen uten hopp.

Bare fuglen under «Fuglen min» viser plaggtriks. Knappen heter «Vis triks» eller «Si hei». Vis én kort reaksjon om gangen, uten lyd. Ved redusert bevegelse beholdes tekst og eventuelle rekvisitter i ro.

Personlighet velges med radioknapper, korte eksempler og en liten fugl som reagerer på valg. Ved redusert bevegelse endrer øyet uttrykk uten animasjon. Stille beholder en tekst for skjermlesere.

På Meg vises ukerekke og personlig rekord direkte i sammendraget. Vis ett plagg med kort status og én knapp «Kle på fuglen». Mål velges ved å prøve låste plagg. Hold fuglen og lagringsknappen synlige under rulling når høyden tillater det. Samle de sjeldnere valgene under «Flere valg».

Garderoben bruker fire kategorier. Hodetelefoner og detektivhatt ligger under «Hode», kappe under «Hals» og solbriller under «Pynt». Vis hvilket plagg et bytte erstatter. På smale skjermer får hodeplagg to kolonner slik at lange navn får plass.

I desember ligger «Prøv juleantrekk» over kategoriene. «Prøv favoritten» vises når barnet har en annen lagret favoritt. Stjernen, teksten på lagreknappen og `aria-pressed` viser hva som lagres.

## Tilgjengelighet

- Tekst har minst 4,5:1 mot bakgrunnen. Store overskrifter har minst 3:1. Kanter på felt og avkrysning har minst 3:1.
- Fokusrammen er 3 px petrol med 2 px luft, på alt som kan få fokus. Etter at siden er tegnet på nytt, står fokus på samme knapp.
- Treffområdene er minst 44 px. Avkrysningen er 48 px.
- Tekst er minst 14 px (0,875 rem), også små merkelapper som «Neste» og ordene under tallene i lommeboken. Fra 1.23.5 gjelder det de voksnes sider også. Unntaket er navnene under ikonene i fanene nederst (12–13 px), som i fanene på iPhone og Android. Får et ord ikke plass, brytes linjen mellom ordene.
- Med 200 % tekst ruller ingen side sidelengs. Fanene bryter ordene, og ikonene i radene holder seg i boksen sin.
- I Windows med høy kontrast får haken og den aktive fanen systemfargene (`forced-colors`).
- `prefers-reduced-motion` slår av hoppet til fuglen og overgangen på avkrysningen.

## Slik justerer du

- **En farge:** endre verdien i `:root` i `css/app.css`. Sjekk kontrasten mot tabellen over. Endrer du petrol, krem eller oransje, endre også konstantene øverst i `js/bird.js` og `theme-color` og manifestet. Logoene og ikonene må da lages på nytt.
- **Skriften:** legg filene i `fonts/` med et nytt navn, med versjonen i navnet, og bytt `@font-face` i `css/app.css`, `preload` i `index.html`, `ASSETS` i `sw.js` og `--font-sans`. Service workeren gir filene i `fonts/` fra kopien, så en fil med samme navn blir ikke byttet på telefonene. Ta med lisensen. Personvernerklæringen og Mer → Konto og personvern (`accountPage` i `js/render.js`) sier at skriften ligger sammen med appen. Lastes den fra et annet nettsted, endre begge tekstene.
- **Størrelser og avstander:** endre `--text-*`, `--space-*` og `--radius-*`.
- **Bredden på nettbrett:** `--content-max` for oppgaveradene, og `grid-template-columns` i `.split.two` for venstre kolonne.
- **Etter en endring:** øk `?v=` i `index.html`, `personvern.html` og `ASSETS` i `sw.js`, og `CACHE` i `sw.js`, kjør `npm test`, og se på Oppgaver hos barnet og forelderen på 390 x 844 og 768 x 1024.

## Tester

`js/render.test.js` sjekker at avkrysningen har riktig navn og `aria-pressed`, at den fullførte raden har klassen `checked`, at bare én oppgave er «Neste», at avkrysningen og detaljknappen er to knapper, at innsendt har haken uten knapp, tomme uker, «Denne uken» med det som gjenstår først og øverst under Uker, like kopier som én rad i forelderens oppgaveliste, at logoene har navn eller er pynt, og at verken logoene eller fuglen er knapper. `scripts/build-site.test.mjs` sjekker at merkefargene, skriften, `theme-color` og manifestet har verdiene i denne filen, at logoene kommer med når siden publiseres, og at service workeren lagrer dem.
