# KryssAv

**Små oppgaver. Stor mestring.**

Familiens oppgaver og lommepenger samlet på ett sted.

**Tilbakemelding** finner du under Mer som forelder og «Hva synes du om KryssAv?» under Meg som barn. Bare foreldre kan be om svar. Ved innloggingsproblemer kan du bruke Kontakt oss. Se [oppsett av e-post og lagring](docs/tilbakemelding.md) før publisering av 1.65.0.

Åpne **Slik fungerer KryssAv** under rollevalgene for å se hvordan familien fordeler oppgaver, godkjenner og betaler, følger sparemål og tilpasser ukeplanen til ett eller to hjem.

En enkel, mobil arbeidsliste for barna i familien. Fugl var den første. Barna huker av oppgaver på telefonen sin. Mamma og Nils godkjenner, ser hva som er tjent, og kan endre listen fra sin egen telefon.

En familie kan ha flere barn. Hvert barn har sin egen ukeplan, sine egne oppgaver, sin egen bonus og sine egne penger. Noen oppgaver kan være felles. Da tar barnet som gjør den først, oppgaven.

Foreldre får en bekreftelse når de lagrer en endring. Automatisk lagring skjer i bakgrunnen. Hvis lagringen mislykkes, vises en feilmelding.

Når du kommer tilbake til appen, henter den ferske data i bakgrunnen. Uendret innhold blir stående. En ny versjon tas i bruk neste gang siden lastes. Du kan laste siden på nytt selv hvis du vil ha oppdateringen med en gang.

Siden er statisk og ligger på GitHub Pages:

https://kryssav.no/

Fra 1.24.2 ligger appen på kryssav.no. Den gamle adressen https://nilsrle.github.io/kryssav/ sender videre dit. Se [Ny adresse](#ny-adresse). Appen het Fugleappen til og med 1.15.0. Se [Navnet KryssAv](#navnet-kryssav).

Før Supabase er koblet på, virker appen i prøvemodus. Da lagres alt bare på den telefonen du bruker.

## Slik brukes den

Barnet logger inn med Google-kontoen sin eller en kode på e-post. Startsiden har «Hei» og barnets navn med fuglen ved siden av, og under det én linje med siste dag for å sende inn, for eksempel «Siste dag fredag, om 2 dager». Fremdriften viser antall først, for eksempel «2 av 7 gjort». Når barnet fortsatt skal velge en oppgave, teller den med. En snarvei går til valget. Barnet ser beløpet for det som er gjort, og totalsummen når alle oppgavene er valgt. Hver oppgave er én rad med en boks til venstre, ikonet, navnet og beløpet under navnet. Boksen er stor nok for tommelen. Samme oppgave to ganger, som «Ta ut av oppvaskmaskin», er én rad med to bokser over hverandre og «50 kr per gang · 0 av 2 ganger». Hver boks gjelder én gang. En oppgave uten sjekkliste kan krysses av med ett trykk. Har den en sjekkliste, vises antall punkter. Trykk på listeikonet for den gangen du vil gjøre, eller på oppgavenavnet for neste gang. Når alle punktene er krysset av, får oppgaven en hake.

Helt ferdige rader ligger under **Vis ferdige oppgaver**. Telleren øverst inkluderer hver gang barnet har gjort en oppgave, også når neste gang fortsatt er åpen. Ved delvis innsending vises like oppgaver samlet. Mangler en vanlig oppgave eller et påkrevd valg, forklarer dialogen at uken ikke teller som hel. Før innsending kan barnet åpne listen og angre ved å ta bort en hake. På Oppgaver og Meg ser barnet hvor mye som gjenstår for å få bonus. Først når en voksen har godkjent arbeidet, vises bonusen som godkjent. Den første som ikke er huket av, er merket «Neste». Trykk på resten av raden, så folder punktene i «ferdig når» og «Slik gjør du det» seg ut. Det som venter på godkjenning, er merket «Til godkjenning». På nettbrett står uken til venstre og listen til høyre. Nederst i listen ligger «Slik virker uken», med reglene bak «?». Nederst på skjermen ligger fanene Oppgaver, Ekstra og Meg, alltid synlige, hver med et ikon over navnet. Under Ekstra står svarene fra de voksne og barnets forslag først, og knappen «Foreslå noe nytt» åpner skjemaet. Før det første forslaget står skjemaet åpent. Barnet kan trykke «Vis eksempler» for flere ideer. På **Meg** vises først «Du skal få» og beløpet som venter på svar fra en voksen. Deretter kommer sparemålet eller «Lag sparemål», den siste takken fra en forelder, «Fuglen min» og tidligere uker. Bonusen står sammen med pengene. Resten ligger under **Innstillinger** nederst på Meg, som er lukket til barnet åpner den: varsler på telefonen (fra 1.31.0), påminnelsen, «Dette vet appen om meg», hjelp til å installere KryssAv, hvem som er innlogget og «Logg ut». Under sparemålet skriver barnet hva det sparer til og hva det koster. Stolpen fylles med det barnet tjener fra målet ble satt. Barnet kan endre navnet og beløpet, og lage et nytt mål når det første er nådd. «Tidligere uker og betalinger» har én linje per uke som er godkjent, med oppgavene, beløpet, bonusen, takken og om uken var hel og er betalt. Før den første hele uken står det hvilket antrekk fuglen får, ikke «0 uker på rad». Lommeboken viser med store tall hva barnet har til gode og hva som venter på godkjenning. Under **Se mer** står hva som er utbetalt, hva barnet har tjent denne uken, denne måneden og totalt. Er tallet for uken eller måneden det samme som totalt, står bare totalt (fra 1.28.0). Hun velger selv rekkefølge med «Endre rekkefølge» under listen og når i uken hun gjør oppgavene. Noen oppgaver kan være merket «velg X av disse». Ett eget område kan følge henne hver uke, som en fast oppgave i den nye listen.

Når hun er fornøyd, trykker hun **Send til en voksen**. Da sendes de avhukede oppgavene til godkjenning. Er noe ikke huket av, sier knappen hva som skjer, for eksempel «Send inn 2 av 7 · 150 kr» og «5 oppgaver blir stengt og gir 0 kr». En forelder godkjenner, eller sender én oppgave tilbake med en beskjed til akkurat den oppgaven. Først når en forelder godkjenner, telles pengene. Forelderen kan skrive en kort takk. Neste gang barnet åpner appen, innen en uke, feirer fuglen med beløpet og takken. Feiringen vises én gang.

Foreldre starter på **Oversikt**. De fem fanene er Oversikt, Oppgaver, Godkjenn, Penger og Mer. Når noe venter, åpner «Venter på svar» godkjenningene og «Til utbetaling» de ubetalte beløpene. Hvert barn har et kort med fremdrift, frist og hvem som betaler. Velg **Se uker** for ukeoppgaver og historikk, eller åpne barnets side for å se det barnet ser.

Velg barn med navneknappene i **Oppgaver** og **Uker**. **Penger** viser samlet ubetalt beløp under «Alle» og beløpet for hvert barn. Når både oppgaver og forslag venter, kan du hoppe mellom dem i **Godkjenn** uten å miste en påbegynt takk eller et prisforslag.

Under **Mer → Familien → Barn** kan du åpne ukeplan, betaling, ukebonus og påminnelse hver for seg. Trykk **Lagre** for å lagre disse valgene sammen. Pause og tilgang til appen har egne handlinger. Skal noen andre betale bare denne uken, åpner du **Betaling → Velg betaler bare for denne uken**. Det tar deg til ukens betalingsvalg for riktig barn. Lagre eventuelle endringer i den faste planen før du går dit.

Øverst under UkerØverst under Uker viser «Denne uken» hva barnet har igjen, først det som gjenstår og så det som er gjort. Under Oppgaver legger de til, endrer, sletter og flytter oppgaver og setter beløp, ikon og hvor mange ganger i uken. Under listen står «Når alt er gjort»: det barnet får i en uke når alt er gjort og godkjent, med bonusen (fra 1.25.0). Med en valggruppe der oppgavene har ulikt beløp, er det et spenn, for eksempel «340–350 kr». De ser også historikk og markerer utbetaling som betalt. Penger har den samme lommeboken som barnet ser, barnets sparemål, og under det utbetalingene. Under «Tjent» står bare tall som sier noe nytt: er alt tjent denne uken, står bare «totalt» (fra 1.28.0). Bare i Penger kan en forelder registrere en betaling. Godkjenn viser først ukene som venter fra alle barna, med navn, og så anbudene barna har sendt (fra 1.24.1). Et anbud har knappene «Godta forslag · 60 kr», «Foreslå pris» og «Avslå». Feltene for beløp og beskjed vises først når du trykker Foreslå pris eller Avslå. Hver oppgave er godkjent som standard og viser punktene barnet huket av, for eksempel «3 av 3 punkter». Over «Godkjenn 7 oppgaver» ser du oppgavesum, eventuell bonus, beløpet til utbetaling og hvem som betaler. Godkjenningen lagres samlet: oppgavene, bonusen og utbetalingen lagres sammen eller ikke i det hele tatt. Har barnet sendt inn mer imens, ber appen forelderen se over og godkjenne på nytt. Endrer en forelder en oppgave mens barnet huker av, blir avhukingen stående. Under Penger står det som er godkjent, men ikke betalt, som «Nils betaler 420 kr», med «Åpne Vipps» som hovedknapp og «Kopier beløp» og «Marker som betalt» under. «Kopier beløp» kopierer bare tallet, så det kan limes inn i Vipps eller nettbanken. «Åpne Vipps» kopierer tallet og åpner Vipps-appen. Mottakeren velger du i Vipps, fordi Vipps ikke har en lenke som fyller inn mottaker og beløp for private overføringer. Har noe ventet fra dagen før eller lenger, står det hvor lenge, for eksempel «Ubetalt i 1 dag».

## Regler

### Ukene barnet er hos dere

Hvert barn har en ukeplan: første dag, hvor mange dager oppholdet varer, og hvor mange dager det går fra én uke til den neste. Et oppdiktet eksempel: Ola er hos familien Berg annenhver uke, fra fredag til fredag. Første uke er fredag 1. januar 2027 til og med fredag 8. januar. Så er han borte 8.–15. januar, hos Berg 15.–22. januar, borte til 29. januar, og deretter 29. januar–5. februar. Så hopper det 14 dager av gangen. 6. januar 2027 er midt i den første uken, så appen sier «Du er hos Berg denne uken». Listen og fristen hører til den uken. Tiden for påminnelsen er dagen familien har valgt (tirsdag som standard) i en uke barnet er der. Fra 1.29.0 sender appen ingen påminnelse. Den kommer i en senere versjon av varsler på telefonen, se [Varsling og påminnelse](#varsling-og-påminnelse).

En uke teller som «her» på ankomstdagen og på avreisedagen. Dagene imellom er barnet et annet sted. Appen sier om barnet er her, og når neste uke starter.

Startdato, lengde på oppholdet og avstanden mellom ukene kan endres for hvert barn under Mer → Familien → Barn. Søsken kan ha ulik plan, for eksempel en uke hver uke for det ene og annenhver uke for det andre.

### Penger

Hver oppgave har sitt eget beløp i kroner. Fugl tjener beløpet for hver oppgave som blir godkjent, også når hun ikke gjør hele listen.

Standardoppgavene er:

| Oppgave | Beløp |
| --- | ---: |
| Vask badet oppe | 80 kr |
| Vask og rydd skogangen | 70 kr |
| Ta ut av oppvaskmaskin (1/2) | 50 kr |
| Ta ut av oppvaskmaskin (2/2) | 50 kr |
| Brett klær (1/2) | 40 kr |
| Brett klær (2/2) | 40 kr |
| Hjelp til med middag | 40 kr |

Samme navn to ganger er to egne oppgaver. Under Oppgaver ser foreldrene like kopier som én rad med «2 ganger i uken · 50 kr per gang» (fra 1.24.0). Under Godkjenn og i «Denne uken» ser de dem som (1/2) og (2/2). Barnet ser like kopier på én rad med én boks per gang (fra 1.23.4). Har kopiene ulikt beløp, ulike punkter eller ulik forklaring, står de hver for seg, med «1. gang av 2» hos barnet og (1/2) og (2/2) i oppgavelisten. Hver gang godkjennes og betales for seg. Forelder åpner oppgaven og bruker pluss og minus under «Hvor ofte?», fra 1 til 7. Det som lagres, gjelder alle gangene.

Foreldre kan endre beløpene. Beløpet som gjelder, er det som sto på oppgaven da den ble sendt inn. Senere endringer gjelder åpne oppgaver og fremtidige uker, ikke det som allerede er sendt inn eller godkjent.

Bonus: når et valgt antall oppgaver er godkjent i samme uke, legges et bonusbeløp på. Bonus er av som standard for nye barn, også når en familie opprettes. Slå på «Bruk ukebonus» under Betaling på barnet. Forslaget er 50 kr når 3 oppgaver er godkjent. Bonusen gis én gang per uke. Både antall og beløp kan endres. Det finnes ingen pengebonus for flere uker på rad.

Bonusen settes for hvert barn.

Velg én fast betaler eller flere foreldre som betaler etter tur under **Mer → Familien → Barn → barnet**. Velg hvem som starter i ukeplanens første uke. Forhåndsvisningen tar hensyn til hvor langt barnet har kommet i planen. **Oversikt → Se uker** lar deg velge en annen forelder for én uke, også utenfor den faste gruppen. Dette endrer ingen godkjente utbetalinger.

Er en godkjent utbetaling ikke markert som betalt dagen etter, står det «Ubetalt i 1 dag» under Penger. Til og med 1.28.1 fikk den som skal betale, også en påminnelse i ntfy. Fra 1.29.0 sendes den ikke.

Sparemål: barnet har ett sparemål om gangen. Det som teller, er det barnet har tjent siden målet ble satt: alt som er godkjent fra da av, med bonus, betalt eller ikke. Det som var tjent før, teller ikke. Endrer barnet navnet eller beløpet, teller det fortsatt fra da målet ble satt. Et nytt mål starter på null. Foreldrene ser målet under Penger, men bare barnet kan endre det. Søsken ser ikke hverandres mål.

### Flere barn og felles oppgaver

- Legg til et barn under Mer → Familien → Barn. Barnet får navn, ukeplan, bonus, hvem som betaler og tid for påminnelse.
- En oppgave er for ett barn eller felles. Velg det under «Hvem gjør den?» når du redigerer oppgaven. Nye oppgaver hører til barnet som er valgt øverst.
- En felles oppgave står hos alle barna som har uke. Barnet som huker den av først, tar den. Den forsvinner da fra søsknenes liste, og bare det barnet får pengene.
- Angrer barnet og fjerner haken, kommer oppgaven tilbake hos søsknene, så lenge uken deres ikke er sendt inn eller over.
- En felles oppgave kan ikke være eget område eller ligge i en valggruppe.
- En oppgave et søsken har tatt, teller ikke mot uken til de andre. Den gjør ikke uken hel alene, og den bryter ikke rekken.
- Hverdagsplikter er for ett barn eller for alle barna. Hvert barn huker av sine egne.
- Barna ser bare sine egne oppgaver, uker, plikter og penger. De ser ikke søsknenes. Foreldre ser alt.
- Oppgaver, uker og penger hører til barnet. Slettes barnet, slettes de også. Se [Slette et barn eller hele familien](#slette-et-barn-eller-hele-familien).

### Pause eller ferieuke

Fra 1.33.0 kan en forelder sette et barn på pause, for eksempel i en ferie eller når barnet er borte. Det gjøres under Mer → Familien → Barn, på barnet, i kortet «Pause». Forelderen velger første og siste dag blant ukene barnet er hos dere, fra uken som pågår og et halvt år frem.

- En uke på pause har ingen oppgaver, ingen valg og ingen påminnelse. Den verken teller eller bryter streaken.
- Settes pausen midt i en uke, forsvinner det barnet ikke har huket av. Det som er huket av, sendt inn eller godkjent, blir, og det kan sendes inn som vanlig. Ekstra oppgaver som alt ligger i uken, blir også.
- Ekstra oppgaver som blir godkjent under pausen, venter til neste uke uten pause.
- Tas pausen bort mens uken pågår, kommer oppgavene tilbake.
- En uke som er over, endres ikke. Den var på pause, eller ikke, også om pausen endres senere.
- Barnet ser «Pause til …» og «Pause denne uken» i stedet for listen, og «Du beholder ukene på rad» under Meg. De voksne ser pausen under Uker, på kortet for barnet og under Barna.
- En pause varer høyst et år. Bare foreldrene kan sette og ta bort pausen.

### Egne oppdrag

Et påbegynt forslag følger med når barnet bytter fane. Utkastet finnes bare i minnet for dette barnet i denne familien. Det forsvinner ved omlasting, utlogging eller bytte av barn. Når en voksen har godkjent arbeidet, viser Ekstra «Se pengene mine». Meg viser hva som er betalt og hva barnet har til gode, også ved flere utbetalinger i én uke.

Barnet kan se et problem, finne en løsning og gi foreldrene et anbud. Det gjøres under fanen Ekstra. Barnet ser ordene «ekstra oppgave», «forslag» og «ny pris», fordi barn ikke skjønner «anbud» og «motbud». Under Godkjenn kan foreldrene velge «Godta forslag», «Foreslå pris» eller «Avslå». Fra 1.23.3 står en ny pris å svare på og barnets forslag øverst, og skjemaet åpnes med «Foreslå noe nytt». Barnet svarer på «Hva vil du gjøre?», «Hvordan vil du gjøre det?» og «Hvor mange kroner vil du ha?». Alle tre må fylles ut. Fra 1.25.0 er «Hva er galt?» borte, fordi hva barnet vil fikse, sier det samme. Et eldre anbud med teksten viser den under Godkjenn som «Problemet».

- Et anbud har hva barnet vil fikse, hvordan det skal løses, og en pris i hele kroner (1–10 000).
- Et barn kan ha 5 anbud som venter på svar. Et anbud som venter, kan trekkes tilbake.
- Foreldrene svarer under Godkjenn. De kan godkjenne prisen, gi et motbud med en annen pris, eller avslå. Et avslag må ha en kort beskjed. Et motbud kan ha en beskjed.
- Et motbud må barnet si ja til før oppdraget starter. Sier barnet nei takk, er anbudet trukket.
- Et godkjent oppdrag blir en ekstra oppgave i barnets liste, merket «Din ekstra oppgave». Er barnet hos Mamma og Nils og uken ikke sendt inn, kommer det med en gang. Ellers kommer det når neste uke starter.
- Oppdraget sendes inn med «Send til en voksen» og godkjennes som de andre oppgavene. Det gir beløpet som ble avtalt, og teller mot bonusen.
- Et oppdrag gjør ikke uken hel. Blir det ikke gjort, gir det 0 kr, men streaken brytes ikke. Det kommer ikke tilbake neste uke.
- En forelder kan avlyse et godkjent oppdrag så lenge det ikke er sendt inn.
- Foreldrene får varsel når et anbud kommer og når barnet svarer på et motbud. Barnet får varsel når foreldrene svarer.

### Send til en voksen

Knappen sender inn det hun har huket av, og stenger uken. Ved delvis innsending viser appen først oppgavene som blir stengt og antall valg som mangler. «Fortsett med oppgavene» går tilbake uten å sende inn. Før noe er huket av, er det ingen knapp. Midt i uken ligger den lys nederst i listen, så den ikke dytter på. Er noe ikke huket av, står det for eksempel «Send inn 2 av 7 · 150 kr», og under «5 oppgaver blir stengt og gir 0 kr». Når alt er huket av, eller det er siste dag i uken og barnet har valgt alle oppgavene, blir den den mørke hovedknappen som ligger fast over fanene. Er alt huket av, står det «Send til en voksen · 370 kr». Når ingen oppgaver er åpne lenger, vises den ikke. Ukesbanneret viser siste dag: «Siste dag i dag», «Siste dag i morgen» eller for eksempel «Siste dag fredag, om 2 dager».

- Oppgaver hun har huket av, blir «venter på godkjenning».
- Oppgaver hun ikke har huket av, blir «ikke gjort». De gir ingen penger.
- Neste uke starter med en helt ny liste. Ingenting blir med videre.
- Hun kan ikke åpne de stengte oppgavene igjen selv.

Hvis uken tar slutt uten at hun har trykket «Send til en voksen», stenges den likevel. Som standard gir da ingen av de åpne oppgavene penger, heller ikke om hun hadde huket dem av uten å sende inn.

En forelder kan slå på **Ved ukeslutt: send inn det som er huket av** under Mer → Familien. Valget gjelder alle barna i familien. Da sendes det hun har huket av, inn av seg selv dagen etter siste dag, som om hun trykket «Send til en voksen» på siste dag. Det teller også for uker på rad. En oppgave der et punkt mangler, sendes ikke inn. Det som ikke er huket av, blir «ikke gjort» og gir 0 kr, som før. Innsendingen skjer neste gang appen åpnes, eller når påminnelsesjobben kjører i GitHub Actions. Oppgavene står under Godkjenn.

En forelder sender én oppgave tilbake om gangen, med den grå knappen «Send tilbake» på raden og en beskjed til akkurat den oppgaven. Resten blir godkjent med knappen under:

- Er uken fortsatt i gang, åpnes akkurat den oppgaven igjen. Hun retter og trykker «Send til en voksen» på nytt.
- Er uken over, heter knappen «Avvis». Oppgaven blir ikke godkjent. Den gir ingen penger, og den flyttes ikke til neste uke.

To voksne kan se på den samme uken fra hver sin telefon. Den som lagrer først, bestemmer. Har den andre allerede godkjent eller sendt tilbake, lagres ingenting, appen laster uken på nytt og sier at uken er endret. Barnet får varsel bare når tilbakesendingen er lagret.

Penger skrives først når en forelder godkjenner. Barnet ser det i appen, med takken fra forelderen. Barnet får ikke varsel på telefonen om godkjenningen ennå. Det kommer i neste versjon av varsler, og takken skal aldri stå i et varsel. Foreldre ser ubetalte beløp under Penger og kan markere dem som betalt.

Under **Oversikt → Se uker** viser både ukesammendraget og detaljene hva barnet har huket av og hva som gjenstår før uken sendes inn.

### Familien

Under **Mer → Familien** står barna først, deretter foreldrene og felles innstillinger. Trykk på et navn for å gjøre endringer.

1. Velg **Inviter forelder** og skriv inn navn og e-post. Velg **Lag invitasjon** og del teksten selv. KryssAv sender ingen e-post automatisk. Ved «Venter på svar» kan du dele på nytt eller trekke invitasjonen tilbake.
2. Forelderen logger inn med samme e-postadresse og trykker **Bli med**. Du kan også dele en foreldrekode som varer i fem minutter. Også da må mottakeren ha en egen konto med bekreftet e-post. Etter kodeinnmelding kan du endre navnet på foreldrekortet.
3. Forelderen har nå tilgang til hele familien. Avtalene om hvem som betaler, fortsetter som før. Velg den nye forelderen på hvert aktuelt barn hvis vedkommende skal betale.

Eldre foreldre uten konto beholder plass i betalingsplanen. Åpne den eksisterende raden og inviter personen derfra, eller velg riktig konto hvis den allerede har tilgang. Bruk «Opprett egen foreldrerad» bare hvis den gamle kontoen tilhører en annen person. Å fjerne tilgang påvirker verken avtaler eller utbetalinger.

Trykk på et barn under **Barn** for å velge betaler, endre ukeplan eller bonus og koble til barnets telefon. Familienavn og ukeslutt ligger under **Felles innstillinger**. Du kan fortsatt velge barn direkte i **Oppgaver**, **Uker** og **Penger**.

Når du legger til en oppgave, starter beløpsfeltet tomt. Velg beløpet selv før du legger til oppgaven.

### Bytte betaler for én uke

Under **Oversikt → Se uker** åpner du «Betaling denne uken» eller en tidligere uke og velger hvem som skal betale ved neste godkjenning. Et beløp som allerede er godkjent, beholder betaleren. Hvis det er ubetalt og planen har en annen betaler, kan du trykke **Bytt betaler** ved beløpet og bekrefte endringen. Dette flytter ingen penger.

Etter godkjenning eller fra barnets uke åpner **Se utbetaling** riktig beløp i **Penger**. Med flere barn kan du velge **Alle** for å se hva som gjenstår å betale i familien. Velg et barn for å se barnets lommebok og tidligere utbetalinger. **Se oppgaver** viser hva beløpet gjelder.

Velg **Åpne Vipps** eller **Kopier beløp**. Kontroller mottakeren i Vipps eller nettbanken. Når pengene er overført, trykker du **Marker som betalt** og bekrefter.

### Legg til en oppgave

Skriv navn og pris under **Ny oppgave**. Velg **Legg til** for å lagre med en gang. **Flere detaljer** tar med begge feltene til skjemaet for blant annet sjekkliste, gjentakelser og bilde. Går du tilbake uten å lagre, får du igjen teksten og prisen du startet med.

### Slik henger beløpene sammen

**Mulig ukelønn** viser hva en vanlig uke kan gi. **Oppgaver på ukelisten** vises ved avvik fra planen eller ekstraoppgaver. Den kan inneholde ekstraoppgaver. Eksempel: 220 kr fra oppgaver + 20 kr fra ekstraoppgaver = 240 kr i ukelisten. Har barnet gjort vanlige oppgaver for 50 kr og ekstraoppgaven for 20 kr, viser barnets side «Huket av 70 av 240 kr».

I **Penger** betyr **Huket av** at oppgavene fortsatt må sendes inn. Når de er sendt inn, går beløpet til **Til godkjenning**. Først etter godkjenning vises det under **Godkjent denne uken**, med eventuell bonus på egen linje. **Til utbetaling** summerer alle godkjente utbetalinger som fortsatt er ubetalt, også fra tidligere uker. Når forelderen markerer en utbetaling som **Betalt**, går den ut av summen til utbetaling, mens godkjent beløp for uken står.

### Status og penger

En avtalt ekstraoppgave står som **Avtalt** fram til den kommer inn i listen. Arbeidet går fra **Huket av** til **Til godkjenning** ved innsending. Etter **Godkjent** vises beløpet under **Til utbetaling**. Først når en forelder registrerer betaling, står det **Betalt**. Hvis uken har flere utbetalinger, viser Ekstra «Betalt» når alle er betalt.

Under **Meg** kommer beløpet som venter på godkjenning først hvis ingenting er klart til utbetaling. Har barnet penger til gode, ser det også hvilken periode eller hvor mange uker beløpet gjelder. Ukens bonus står for seg.

### Fuglen min

Fuglen heier når barnet gjør den første oppgaven, er halvveis, har én igjen eller er ferdig. På korte lister kommer én melding om gangen. På **Meg → Fuglen min** ser barnet ukens fremdrift og neste plagg. Trykk på **Vis triks** for å se fuglen danse med hodetelefoner eller finne spor med detektivhatten. Ved neste trykk får et annet plagg tur. Uten plagg står det **Si hei**. Med redusert bevegelse svarer fuglen uten animasjon.

Under **Kle på fuglen → Flere valg → Navn og personlighet** kan barnet gi fuglen navn og velge **Rolig**, **Tøysete**, **Kul**, **Energisk** eller **Stille**. Trykk på et valg for å prøve reaksjonen. Velg **Lagre fuglen** for å beholde den. Rolig er valgt fra start. Replikkene varierer fra uke til uke.

**Stille** lar fuglen reagere uten synlige snakkebobler. **Slå av både bevegelse og heiarop på Oppgaver** slår også av bevegelsene ved avkrysning. Barnet kan fortsatt vise triks på Meg. Alle valg er uten lyd.

På **Meg** ser barnet ukerekke, personlig rekord og neste plagg. Trykk på ukerekken for å se reglene og totalt antall hele uker.

Under **Kle på fuglen** kan barnet kombinere plagg for hodet, halsen, halen og pynt. Caps og halstørkle er tilgjengelige fra første dag. Et låst plagg vises bare i forhåndsvisningen. **Tilbake til antrekket** viser forrige plagg igjen. **Bruk antrekket** lagrer de tilgjengelige valgene, også mens et låst plagg prøves. **Ingen** tømmer en kategori.

Velg **Velg som plaggmål** mens et låst plagg prøves. Målet lagres med én gang og vises på Meg. **Velg automatisk** går tilbake til appens forslag. **Flere valg** inneholder blant annet automatisk ukeantrekk og favoritt.

Etter 25, 50 og 100 godkjente oppgaver kan barnet velge solbriller, hodetelefoner og kappe. Første gang barnet selv foreslår en ekstraoppgave, gjør den og får den godkjent, får fuglen en detektivhatt. Tidligere oppgaver teller også. Barnet velger selv når det vil ta på de nye plaggene.

I desember kan barnet velge **Prøv juleantrekk**. Nisselue, juleskjerf og snøfnugg kan velges hver for seg hele året. Pynt på halen blir med.

Velg **Husk som favoritt** og **Bruk og lagre favoritt** for å huske ett antrekk. **Prøv favoritten** henter det frem igjen. Trykk på den fylte stjernen og bekreft for å fjerne favoritten. **Avbryt** forkaster endringer i antrekket og favoritten. Navn, personlighet og plaggmål som allerede er lagret, beholdes.

### Uker på rad

Barnet ser også sin personlige rekord. Etter godkjenning feires nye rekorder og antrekk sammen med den vanlige takken. Rekorden, alle hele uker og opptjente antrekk beholdes når en rekke brytes.

Tallet under fanen Meg er antall uker på rad der hele listen ble sendt inn innen uken var slutt, og deretter godkjent. Det gir ikke penger. Det er bare for å se at hun holder det gående. Før den første hele uken vises ikke tallet. Da står det hvilket antrekk den første hele uken gir fuglen.

En uke der noe ble stengt som «ikke gjort», bryter rekken. En uke som venter på godkjenning, kan fortsatt telle hvis alt var sendt inn i tide og blir godkjent.

En uke der barnet ikke har noe å gjøre, verken teller eller bryter rekken. Det gjelder for eksempel en ferieuke der dere har fjernet oppgavene, eller en uke der søsken tok alle de felles oppgavene. Under Uker står det «Ingen oppgaver». En uke med et valg barnet ikke tok, bryter rekken som før.

Fuglen får nye antrekk etter 1, 3, 6, 10 og 15 hele uker. Barnet beholder plaggene selv om rekken brytes.

### Faste oppgaver, barnets valg og hverdagsplikter

- Faste oppgaver kommer på ukelisten hver uke.
- Trykk «La barnet velge mellom oppgaver». Merk minst to av barnets egne oppgaver som gjøres én gang i uken. Velg hvor mange barnet skal gjøre. Du ser hva barnet kan tjene når oppgavene er godkjent.
- «Rediger valgene» lar deg endre utvalget. Tar du ut en oppgave, blir den fast. «Gjør alle oppgavene faste» avslutter valget uten å slette oppgavene.
- Eldre oppgaver merket «Ditt område» er fortsatt faste. Appen spør før merkingen fjernes hvis oppgaven gjøres felles eller skal gjentas flere ganger i uken.
- Hverdagsplikter er en egen, kort liste. De gir ikke penger og teller ikke ved innsending. Avhukingen der gjelder bare den dagen.

### Hva som skjer når foreldre endrer listen

- Ny oppgave, nytt navn, nytt beløp, ny forklaring eller ny rekkefølge gjelder åpne oppgaver med en gang, og alle uker som ikke er stengt.
- En uke som er sendt inn eller stengt, beholder oppgavene slik de var.
- Sletting fjerner oppgaven fra åpne uker. Det som allerede er sendt inn, blir liggende til det er godkjent eller avvist.
- Neste uke bygges fra listen slik den ser ut når uken starter.

## Arkitektur

Alt brukeren ser, er statiske filer: `index.html`, `personvern.html`, `css/app.css`, `js/`, ikonene, skriften i `fonts/` og Supabase-biblioteket i `vendor/`. Ingenting lastes fra andre nettsteder, bortsett fra Turnstile når CAPTCHA er på. Farger, skrift, logoer og ikoner er beskrevet i [docs/designprofil.md](docs/designprofil.md), og fargene endres i `:root` øverst i `css/app.css`. Byggesteget kopierer bare de filene til mappen som publiseres (`scripts/build-site.mjs`). Reglene for uker, penger, streak og stenging ligger i `js/logic.js`, og testes med `node --test`.

Når `js/config.js` har Supabase-URL og den offentlige nøkkelen, logger familien inn med Google eller en engangskode på e-post, via Supabase Auth. Et barn kan også logge inn med en kode fra en voksen, uten e-post. Bare e-postadresser i `allowed_emails` og telefoner som har brukt en kode, får en rad i `members`, med rollen `parent` eller `child`. Radbeskyttelse (RLS) i `supabase/schema.sql` gjør at:

- hver familie bare ser og endrer sitt eget. Databasen kan ha flere familier, og en konto kan være med i flere
- foreldre kan lese alt i familien, og et barn kan bare lese sine egne oppgaver, uker, plikter og penger, pluss de felles oppgavene og pliktene. Barnet ser ikke de voksne
- barnet kan huke av, velge rekkefølge, velge i valggrupper, huke av hverdagsplikter, sende inn uken, sette sin egen påminnelse og sende, trekke og svare på sine egne anbud
- barnet ikke kan godkjenne, endre beløp, betale eller endre oppgavelisten
- foreldre kan alt det
- ingenting kan leses eller kalles uten innlogging, heller ikke vedlikeholdet av ukene
- ingen familie kan fylle databasen: tekst har en øvre lengde, og en familie kan ha høyst 12 barn, 200 oppgaver, 50 hverdagsplikter, 30 kontoer og 6 voksne. Et barn kan sende høyst 20 anbud og lage høyst 20 sparemål i døgnet
- en ny familie kan bare opprettes når det er slått på, og bare av en konto med bekreftet e-post. Koder for å bli med lagres bare som hash, gjelder i 15 minutter (en kode for en voksen i 5), kan brukes én gang, og den som prøver seg frem, stoppes etter 10 feil forsøk. Når en voksen kommer inn med kode, får de andre voksne varsel

Uten konfigurasjon brukes `localStorage` på telefonen. Da finnes en bryter med hvert barn og Forelder, så alle visningene kan prøves. Den bryteren finnes ikke når innloggingen er på.

Fra 1.30.0 kan de voksne få varsler på telefonen, uten en egen app (Web Push). Hver voksen slår dem på under Mer → Varsler, på sin egen telefon. De får varsel når et barn sender inn uken, sender et anbud eller svarer på et motbud. Databasen legger varselet i en kø, og funksjonen `send-push` hos Supabase krypterer og sender det (`supabase/functions/send-push/`). Fra 1.31.0 kan barna også slå på varsler, under Meg → Innstillinger. De får varsel når uken er godkjent, når en oppgave må gjøres på nytt, og når en voksen svarer på et anbud. Fra 1.32.0 kommer påminnelsen også som varsel: til barnet når det har noe igjen i uken, og til de voksne når en ukelønn ikke er betalt dagen etter. Se [Varsler på telefonen](#varsler-på-telefonen-1300). ntfy ble fjernet i 1.29.0, fordi ingen tok det i bruk. Påminnelsesjobben kjører i GitHub Actions (`scripts/remind.mjs`), og en liten Cloudflare Worker starter den to ganger i timen (`worker/remind.js`). Den sender påminnelsene og stenger uker som er gått ut, selv om ingen har åpnet appen. Har familien valgt det, sendes det som er huket av, inn samtidig. Etter sju dager sletter jobben en slettet familie for godt. Foreldrene ser når den kjørte sist.

## Utvikling og prosjektstatus

[Status](docs/status.md) · [Kodekart](docs/kodekart.md) · [Plan](docs/prosjektplan.md) · [Ny enhet og publisering](docs/publisering.md)

| Kommando | Resultat |
|---|---|
| `npm run status` | Utgave, forventet skjema, neste forslag og lokal Git-status |
| `npm run status -- --live` | Også GitHub-kjøringer for gjeldende commit |
| `npm run status:write` | Oppdatert statusfil fra endringslogg, skjema, cache og plan |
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

### Databaseoppgraderinger fra 1.60

Bruk `supabase/schema.sql` ved ny installasjon. [Migreringene](supabase/migrations/) dekker endringer fra skjema 1.55.0. Første fil gjelder 1.55.0 → 1.59.0 og er allerede installert på kryssav.no. Versjon 1.60 krever ingen databaseoppdatering.

Ved neste skjemaendring oppdaterer du både det samlede skjemaet og en ny fil med tidsstempel i `supabase/migrations/`. Sjekk startversjonen under lås, kjør endringen i én transaksjon og sett ny versjon til slutt. Verifiser `public.schema_version`, tilgang og bevarte data. GitHub Pages kjører aldri migreringer i produksjon. Eldre migreringer fra før 1.55 er ikke med i mappen.

`npm run test:db` skal bare kjøres på en testserver. Den oppretter og sletter egne testdatabaser. Den tester også oppgraderingen med eksisterende oppgaver og utbetalinger. Testene i JavaScript og SQL deler [eksempler på betalerrotasjon](supabase/test/fixtures/betalere.csv).

### Målinger og tidligere endringer

Fra 1.59 viser `npm run benchmark` også hvor mye plass pliktkryss og påminnelser tar i en syntetisk familie med opptil fem års historikk. Tallene gjelder ukomprimert JSON. Appen henter bare dagens rader fra disse to tabellene ved oppstart.

Fra 1.58 kan du teste innloggingssteg, synkronisering og garderoben samlet med `node --test js/login.test.js js/live.test.js js/wardrobe.test.js`. Testene bruker lokale data og sender ingen e-post.

Fra 1.57 beholder barnets oppgaveliste uendrede kort ved avkryssing. Lagringen hopper over uendret historikk. Målingene ligger i [teknisk plan](docs/teknisk-plan.md).

Fra 1.56 hentes uavhengige data parallelt under oppstart. Medlemskapet kontrolleres før familiedata leses. I 1.59 brukes databaseskjema 1.59.0. Kjør hele `supabase/schema.sql` før publisering. Visningen `week_tasks` krever PostgreSQL 15 eller nyere og bruker den innloggedes tilgang. Den samler oppgavene per uke og utelater instruksjoner, bilder, sjekkpunkter og tilbakemeldinger for godkjente og ikke utførte oppgaver i avsluttede, tidligere uker. Mangler visningen, henter appen originalene.

Kjør `npm run benchmark` for å måle lokal ytelse med 4–260 uker syntetisk historikk. Sammenlign på samme maskin med samme Node-versjon. Se [teknisk plan](docs/teknisk-plan.md) for metode og målinger.

`npm test` tester reglene, lagringen, påminnelsens adresse og feilmeldinger, at tekst fra databasen aldri blir HTML på skjermen, at bygget til GitHub Pages bare har appens filer, og at sikkerhetsreglene i siden (CSP) passer appen.

Databasetestene kjører `supabase/schema.sql` i en tom Postgres og sjekker hvem som kan lese, skrive og kalle funksjonene, at søsken ikke ser hverandres data, at to familier ikke ser eller rører hverandres data, hvordan felles oppgaver tas, og hva som skjer ved ukeslutt. De oppgraderer også en database fra 1.0.12 og sjekker at alt blir Fugls og familien Mamma og Nils. De trenger en lokal Postgres der brukeren `postgres` har passordet `postgres`, eller `PGHOST`, `PGUSER` og `PGPASSWORD` satt til noe annet:

```bash
npm run test:db
```

Begge testene kjører i GitHub Actions ved hver push til `main` og i pull requests (`.github/workflows/test.yml`). Publiseringen stopper hvis `npm test` eller databasetestene feiler. Alle handlingene i arbeidsflytene er låst til en bestemt commit, med versjonen som kommentar. Dependabot foreslår nye versjoner hver mandag i én pull request (`.github/dependabot.yml`), og testene sjekker at ingen handling bruker en tag som `@v4`.

På localhost kan du legge `?dato=2027-01-06` etter adressen for å se appen som om det var den dagen. Det virker ikke på GitHub Pages.

## GitHub Pages

Workflow-filen `.github/workflows/pages.yml` publiserer appen når noe pushes til `main`. Jobben `build` tester og bygger, `deploy` publiserer og `verify` kontrollerer produksjon mot samme commit.

Bare filene appen trenger, publiseres: de to sidene, skriptene, stilarket, manifestet, service workeren og ikonene. `scripts/build-site.mjs` kopierer dem til mappen `_site`, og det er den som lastes opp. README, `supabase/`, `docs/`, `worker/`, testene, skriptene og `package.json` ligger bare i repoet. Bygget stopper hvis en side, manifestet, `sw.js` eller et skript peker på en fil som ikke er med. Lager du en ny fil som appen laster, skriv den inn i `SITE_FILES` i `scripts/build-site.mjs`. Du kan bygge selv med `node scripts/build-site.mjs` og se hva som er med i `_site`. Bygget tømmer mappen det skriver til, så det stopper hvis mappen er repoet, en mappe over det eller en annen mappe i repoet enn `_site`.

Før 1.13.0 ble hele repoet publisert. Filene er borte fra nettstedet etter neste publisering, men de ligger fortsatt i Git-historikken.

Det du må gjøre én gang i GitHub:

1. Åpne repoet `nilsrle/kryssav`.
2. Gå til Settings → Pages.
3. Under Build and deployment, sett Source til **GitHub Actions**.
4. Merge pull requesten til `main`.
5. Vent til oppdraget «Publiser til GitHub Pages» er grønt.
6. Siden ligger da på https://nilsrle.github.io/kryssav/. Med et eget domene under Settings → Pages → Custom domain ligger den der i stedet. KryssAv bruker `kryssav.no` fra 1.24.2. Se [Ny adresse](#ny-adresse).

Arbeidsflyten publiserer med GitHub Actions. Da trengs ingen `CNAME`-fil i repoet, og GitHub ser bort fra en som finnes. Domenet står bare i innstillingene.

Første gangen kan GitHub spørre om miljøet `github-pages` skal godkjennes. Godkjenn det.

Beskytt `main`, så ingen kan publisere uten en pull request med grønne tester (CI-02 i [CODE_REVIEW.md](CODE_REVIEW.md)):

1. Settings → Branches → Add branch ruleset (eller «Add rule») for `main`.
2. Krev pull request før merge, og krev at sjekken `test` er grønn.
3. Blokker force-push og sletting.
4. Settings → Environments → `github-pages` → Deployment branches: bare `main`.
5. Settings → Code security: slå på Dependabot alerts.

## Sikkerhetsregler i siden (CSP)

Fra 1.20.2 har `index.html` en Content Security Policy. Nettleseren laster bare appens egne filer, snakker bare med Supabase-prosjektet og Turnstile, og kjører ingen skript eller stil som står i selve HTML-en. Lurer noen inn HTML i appen, kjøres den ikke. GitHub Pages kan ikke sende svarhoder, så regelen står som en meta-tag i siden. Appen starter heller ikke inne i en annen side, så ingen kan legge den i en usynlig ramme og lure en forelder til å trykke.

`npm run assets` oppdaterer hashen i `script-src` når importkartet endres. `npm test` kontrollerer den uavhengig. Bytter du Supabase-prosjekt eller legger til en tjeneste på nett, må adressen inn i CSP-en også. Detaljene står i [docs/arkitektur.md](docs/arkitektur.md#sikkerhetsregler-i-nettleseren-csp).

Hvis `deploy` feiler med «No artifacts named "github-pages"», har GitHub ikke rukket å vise opplastingen ennå. Åpne kjøringen under Actions og trykk **Re-run failed jobs**. Da publiseres de samme filene uten ny opplasting.

## Det du må gjøre selv

Appen kan ikke opprette Google- eller Supabase-prosjektet for deg.

1. Skru på GitHub Pages med kilde **GitHub Actions**, som over.
2. Opprett et Supabase-prosjekt og kjør `supabase/schema.sql`. Legg inn e-posten din i familielisten, som vist under [Supabase](#supabase).
3. Lim inn Project URL og den offentlige nøkkelen i `js/config.js`, og push til `main`. Både ny publishable-nøkkel (`sb_publishable_...`) og eldre anon-nøkkel (`eyJ...`) virker. Secret- og service_role-nøkkelen skal aldri ligge der.
4. Lag en Google OAuth-klient og slå på Google-innlogging i Supabase. Legg inn adressene under.
5. Legg inn `SUPABASE_URL` og `SUPABASE_SERVICE_ROLE_KEY` som hemmeligheter i GitHub, så påminnelsesjobben stenger uker som er over, også når ingen åpner appen. Sett opp workeren i Cloudflare som starter den. Se [Start påminnelsen fra Cloudflare](#start-påminnelsen-fra-cloudflare).
6. Valgfritt: slå på innlogging med kode for barn uten e-post, og la andre familier opprette seg selv. Se [Nye familier og koder](#nye-familier-og-koder).
7. Før andre familier slipper til: slå på sjekken mot roboter. Se [CAPTCHA med Cloudflare Turnstile](#captcha-med-cloudflare-turnstile).
8. Valgfritt: varsler på telefonen. Lag nøklene, legg den private i Supabase og den offentlige i `js/config.js`, og legg ut funksjonen `send-push`. Se [Varsler på telefonen](#varsler-på-telefonen-1300).

Publishable-nøkkelen og den eldre anon-nøkkelen er laget for å ligge i nettleseren. Secret-nøkkelen og service_role-nøkkelen skal bare ligge som hemmelighet i GitHub, aldri i `js/config.js`.

## Supabase

1. Gå til https://supabase.com og opprett et gratis prosjekt.
2. Åpne SQL Editor, lim inn hele `supabase/schema.sql`, og kjør.
3. Legg inn din egen Google-adresse som forelder i den første familien (`f-1`), i SQL Editor. Bytt ut adressen og navnet:

   ```sql
   insert into public.allowed_emails (family_id, email, role, display_name)
     values ('f-1', 'din.adresse@example.com', 'parent', 'Nils');
   ```

   Logg inn i appen med den adressen og trykk «Bli med». Fra 1.19.0 legger `schema.sql` ikke inn eksempeladresser. Det første barnet heter Fugl og starter i dag med én uke om gangen. Navnet og ukeplanen endres under Mer → Familien → Barn.
4. Du kan også legge til adressene senere i appen når du selv er logget inn som forelder: en forelder under Mer → Familien → Inviter forelder, og et barn under Mer → Familien → Barn → barnet, på kortet «Telefonen til …» (fra 1.34.0). Der er barnet valgt, så kontoen er koblet til barnet med en gang. Har familien bare ett barn, kobles en barnekonto uten barn til det barnet når `schema.sql` kjøres. Fra 1.11.0 blir ingen med av seg selv. Den som står i listen, ser «Invitasjon» når den logger inn, og trykker «Bli med» eller «Nei takk». «Nei takk» fjerner e-posten fra listen. KryssAv sender ingen e-post når du legger inn en adresse. Fra 1.22.0 kommer det derfor en boks rett under skjemaet med **Del invitasjonen** (delingsmenyen på telefonen: SMS, Messenger, e-post og så videre), **Kopier teksten** og **Send på e-post**. Teksten sier hvem som er lagt inn, i hvilken familie, hva de skal trykke, og hvilken e-post de skal logge inn med, og lenken til appen følger med. For foreldre vises **Del invitasjon** mens invitasjonen venter. Fjerner du en e-post, mister den kontoen tilgangen med en gang. Appen spør først. Du kan ikke fjerne din egen konto eller gjøre den til en barnekonto. Det må den andre forelderen gjøre, så familien alltid har minst én forelder. Fra 1.34.0 bytter ingen e-post rolle i appen: fjern den først, og legg den inn på nytt på riktig sted. I SQL Editor kan du fortsatt endre alt.
5. Kjør `supabase/schema.sql` på nytt hvis du allerede har kjørt en eldre utgave. Filen kan kjøres flere ganger. Den endrer ikke oppgaver, beløp, uker, godkjenninger eller utbetalinger som finnes. Standardoppgavene legges bare inn første gang. Når en ny versjon endrer databasen, sier `CHANGELOG.md` at filen må kjøres på nytt, og når. Kjør den da i Supabase → SQL Editor. GitHub Pages oppdaterer bare nettsiden, ikke databasen. Til det er gjort, sier appen at databasen ikke er oppdatert.
6. Fra versjon 1.1.0 kan familien ha flere barn. Første gang den nye filen kjøres, lages barnet Fugl av de gamle innstillingene: ukeplan, bonus, betaler, Fugls påminnelse og Fugls emne. Alle oppgaver, plikter, uker, godkjenninger og utbetalinger blir Fugls. Ukene får ny id med barnet foran, for eksempel `fugl_2027-01-01`. Utbetalingene beholder sin id og følger med.
   Fra versjon 1.4.0 kan databasen ha flere familier. Første gang den nye filen kjøres, blir alt dere har, familien «Mamma og Nils» med id `f-1`. Påminnelsen og emnene til Mamma og Nils flyttes dit fra innstillingene. Appen ser lik ut for dere. En ny familie lages foreløpig i SQL Editor, som vist under.
   Fra versjon 1.5.0 står de voksne i familien i en egen liste. Første gang den nye filen kjøres, blir Nils og Mamma de voksne i familien `f-1`, med emnene de hadde. Hvem som betaler for hvert barn, er det samme som før.
   Fra versjon 1.6.0 kan en utbetaling ha en takk fra forelderen (`payouts.thanks`), og familien kan velge innsending ved ukeslutt (`families.auto_submit`, av som standard).
   Fra versjon 1.7.0 lagres en godkjenning samlet av databasefunksjonen `approve_week`. Til `schema.sql` er kjørt på nytt, lagrer appen godkjenningen som før. Databasen har også en versjon. Er den eldre enn appen, får foreldrene en gul stripe øverst om å kjøre `schema.sql` på nytt.
   Fra versjon 1.8.0 har barna sparemål (`goals`), og påminnelsen husker hvilke utbetalinger den har minnet om (`pay_reminders`). Til `schema.sql` er kjørt på nytt, mangler sparemålet, og den som betaler, får ingen påminnelse. Resten virker.
   Fra versjon 1.10.0 kan en familie opprettes i appen, og en forelder kan lage koder for å bli med. Det krever at `schema.sql` er kjørt. Se [Nye familier og koder](#nye-familier-og-koder). Til den er kjørt, sier appen at databasen ikke kjenner koder ennå.
   Fra versjon 1.11.0 må den som står i familielisten, svare ja før kontoen blir med. Kontoer som allerede er med, merker ingen forskjell. En forelder kan slette et barn eller hele familien i appen. Til `schema.sql` er kjørt, sier appen at databasen ikke er oppdatert når noen prøver.
   Fra versjon 1.12.0 kan en slettet familie hentes tilbake i sju dager. Kjør `schema.sql` før appen publiseres. Databasen virker også med 1.11.0 av appen, men 1.12.0 av appen sier at slettingen kan angres, og det stemmer ikke før `schema.sql` er kjørt.
   Fra versjon 1.13.0 lagres «Send tilbake» av databasefunksjonen `send_back`, og en godkjent oppgave kan ikke endres med vanlig lagring. Kjør `schema.sql` **før** appen publiseres. 1.12.0 av appen virker med den nye databasen. Med en eldre database sier 1.13.0 av appen at databasen ikke er oppdatert når en forelder sender tilbake, og ingenting lagres. Godkjenning virker.
   Fra versjon 1.15.0 gjelder en kode for en voksen i 5 minutter, og de voksne får varsel når en ny forelder kommer inn med kode. Hvem som opprettet en familie, kan ikke endres fra appen. Kjør `schema.sql`. Rekkefølgen er fri: 1.14.0 av appen virker med den nye databasen, og 1.15.0 av appen virker med den gamle, men da får foreldrene en gul stripe om å kjøre `schema.sql`.
   Fra versjon 1.14.0 lagrer påminnelsen når den kjørte (`reminder_ran`). Foreldrene ser tidspunktet under Mer → Varsler, og får en gul stripe når det er mer enn tre timer siden. Kjør `schema.sql`. 1.13.0 av appen virker med den nye databasen. Med en eldre database går påminnelsen som før, og loggen får en gul advarsel om at tidspunktet ikke er lagret.
   Fra versjon 1.19.0 sjekker `approve_week` at betaleren er den uken skal ha nå, barnets telefon laster ikke lenger familien om og om igjen, og påminnelsen husker hvem som ikke fikk varselet (`reminder_log.retry`). Kjør `schema.sql`. Rekkefølgen er fri. Med den gamle databasen får foreldrene en gul stripe, barnets telefon laster familien hele tiden som før, og påminnelsen sletter merket når ntfy svarer feil for alle. Fikk bare noen varselet, står det en advarsel i loggen.
   Fra versjon 1.20.0 kopieres bildet til en oppgave ikke lenger inn i hver uke, tilgangsreglene sjekker tilgangen én gang per spørring, og `claim_membership` skriver bare når noe er endret. Kjør `schema.sql`. Rekkefølgen er fri. 1.19.0 av appen virker med den nye databasen, men viser ikke bildet i ukene før appen er oppdatert. Med den gamle databasen får foreldrene en gul stripe.
   Fra versjon 1.22.0 kan telefonen til et barn kobles til med et tall med seks sifre (`pairings`, `start_pairing`, `pairing_status`, `offer_pairing`, `confirm_pairing`). Se [Koble til telefonen til et barn med et tall](#koble-til-telefonen-til-et-barn-med-et-tall-1220). Kjør `schema.sql`. Rekkefølgen er fri. 1.21.0 av appen virker med den nye databasen. Med den gamle databasen får foreldrene en gul stripe, og «Vis et tall» og «Koble til» sier at databasen må oppdateres. Koden fra en voksen virker som før.
   Fra versjon 1.9.0 ser barna ikke emnene til de voksne, og databasen sender varslene som starter hos barnet. `schema.sql` slår på utvidelsen pg_net. Kan den ikke det, står det en advarsel i SQL Editor, og foreldrene får en gul stripe. Slå da på pg_net i Supabase → Database → Extensions, og kjør filen på nytt. Barna kan ha sett emnene før, så lag gjerne nye emner for de voksne under Mer → Varsler, steg 2, og abonner på dem i ntfy. Til `schema.sql` er kjørt, varsler barnets telefon som før.
   Fra versjon 1.30.0 har databasen tabellene for varsler på telefonen (`push_subscriptions` og `push_outbox`) og funksjonene `save_push_subscription`, `forget_push_subscription`, `push_test`, `push_take` og `push_forget`. `child_action` legger et varsel i kø til de voksne når barnet sender inn uken, sender et anbud eller svarer på et motbud, men bare når en voksen i familien har slått på varsler. Kjør `schema.sql` etter at appen er publisert. 1.30.0 av appen virker med databasen 1.29.0, men viser en gul stripe, og «Slå på varsler» sier at databasen ikke er oppdatert. 1.29.0 av appen virker med den nye databasen.
   Fra versjon 1.31.0 får barna varsler. `push_outbox` har kolonnen `child_id`, og den interne `queue_child_push` legger et varsel i kø til barnet når en voksen godkjenner uken (`approve_week`), sender en oppgave tilbake (`send_back`) eller svarer på et anbud (triggeren `push_mission_answer`). Kjør `schema.sql` etter at appen er publisert. 1.31.0 av appen virker med databasen 1.30.0, men viser en gul stripe hos de voksne, og barna får ingen varsler før `schema.sql` er kjørt. 1.30.0 av appen virker med den nye databasen.
   Fra versjon 1.32.0 kommer påminnelsen som varsel. Påminnelsesjobben regner ut hvem som skal ha en påminnelse, og gir listen til `queue_reminders`. Bare `service_role` kan kalle den. Den merker påminnelsen (`reminder_log` eller `pay_reminders`) og legger varselet i køen i samme transaksjon. Så ber jobben `send-push` sende køen, med service-nøkkelen. Gjør dette i denne rekkefølgen: legg ut `send-push` på nytt fra `supabase/functions/send-push/` (den godtar nå service-nøkkelen), kjør `schema.sql`, og publiser appen. Publiseres appen først, sier påminnelsesjobben i loggen at påminnelsene ikke er sendt, og foreldrene får en gul stripe til `schema.sql` er kjørt. Er `send-push` ikke lagt ut på nytt, blir kjøringen rød med beskjed om det. 1.31.0 av appen virker med den nye databasen.
   Fra versjon 1.33.1 kan en forelder legge til et barn igjen. Fra 1.20.0 til 1.33.0 avviste databasen et nytt barn fra appen med «new row violates row-level security policy for table children» (RLS-01). Regelen for å lese `children` slipper nå en forelder i familien gjennom før den slår opp barnet. Kjør `schema.sql` **før** appen publiseres. Med en eldre database får foreldrene beskjed om at databasen ikke er oppdatert. 1.33.0 av appen virker med den nye databasen.
   Fra 1.47.0 ligger fuglens navn, antrekk og demping på barnets profil. Fra 1.48.0 lagres egne kombinasjoner i `children.bird_wardrobe`. Kjør hele `supabase/schema.sql` før publisering og kontroller at `schema_version.version` er `1.55.0`. Tidligere antrekk beholdes.

   Fra 1.36.0 krever nye foreldre en egen konto. Kjør hele `supabase/schema.sql` før den nye klienten publiseres. Gamle rotasjoner får en fast deltakerliste. Se [oppgraderingen](docs/arkitektur.md#familien-i-1360).

   Fra versjon 1.33.0 kan et barn ha pause (F-01). `children` har kolonnene `pause_from` og `pause_until`, og `periods` har `paused`. `maintain_periods` setter pausen på uken som pågår, og lager ingen oppgaver i den. `child_action('pick')` avviser en uke på pause, og et barn kan ikke endre `paused`. Kjør `schema.sql` **før** appen publiseres. Appen lagrer de nye kolonnene, så med en eldre database får foreldrene beskjed om at databasen ikke er oppdatert når de lagrer. 1.32.0 av appen virker med den nye databasen, men ser ikke pausen.
   Fra versjon 1.29.0 er ntfy fjernet. `schema.sql` sletter kolonnene med emner (`ntfy_topic`, `ntfy_nils`, `ntfy_mor`, `ntfy_fugl`), kolonnen `schema_version.notify` og funksjonene som sendte varsler. Ingen familie hadde fylt inn et emne, så ingen data går tapt. Publiser appen **før** du kjører `schema.sql`. 1.29.0 av appen virker med den gamle databasen, men viser en gul stripe til `schema.sql` er kjørt. En eldre app som fortsatt er åpen etter at `schema.sql` er kjørt, kan ikke lagre et nytt barn eller en ny voksen før den er lastet på nytt. pg_net blir stående hvis den er slått på, men brukes ikke.
   ```sql
   -- En ny familie med ett barn og en forelder, laget for hånd. Fra 1.10.0 kan forelderen gjøre dette i appen.
   -- Id-ene må være nye: små bokstaver, tall og bindestrek.
   insert into public.families (id, name) values ('f-2', 'Familien Berg');
   insert into public.adults (family_id, id, name, position) values ('f-2', 'mor', 'Mor', 0);
   insert into public.children (id, family_id, name, position, payer_mode) values ('per', 'f-2', 'Per', 0, 'mor');
   insert into public.allowed_emails (family_id, email, role, display_name, child_id) values
     ('f-2', 'forelder@eksempel.no', 'parent', 'Mor', null),
     ('f-2', 'per@eksempel.no', 'child', 'Per', 'per');
   ```

   Navnet på familien står i barnas uke, for eksempel «Per er hos Familien Berg denne uken». Forelderen logger inn, legger til oppgavene og flere voksne i appen. Samme e-post kan stå i flere familier. Da åpner appen den familien som var åpen sist på telefonen, og «Familier» under Mer eller Meg bytter.
7. Gå til Project Settings → API Keys. Kopier Project URL og den offentlige nøkkelen. Det kan være den nye **publishable**-nøkkelen (`sb_publishable_...`) eller den eldre **anon**-nøkkelen (`eyJ...`). Begge virker i appen.
8. Lim dem inn i `js/config.js` i feltet `supabaseAnonKey`:

```js
window.KRYSSAV_CONFIG = {
  supabaseUrl: "https://DITT-PROSJEKT.supabase.co",
  supabaseAnonKey: "sb_publishable_...",
  codeLogin: false,
  turnstileSiteKey: "",
};
```

9. Commit og push. Ikke lim inn `sb_secret_...` eller `service_role`.

Etter dette må alle logge inn. Prøvedata fra telefonen blir ikke kopiert over.

### Nye familier og koder

Fra 1.10.0 kan en forelder lage en kode for et barn eller en voksen. Lag barnekoden under Mer → Familien → Barn → barnet og foreldrekoden under Mer → Familien → Inviter forelder. Koden har 10 tegn, for eksempel `7K3QM-X9P2D`, og kan brukes én gang. En kode for et barn gjelder i 15 minutter. En kode for en voksen gjelder i 5 minutter, fordi den som bruker den, blir forelder og ser alt. Appen spør derfor før den lager en slik kode, og viser den med en advarsel. En e-post som står som barn i familien, kan ikke bruke en kode for en voksen. Koden lagres bare som en hash. Den som har logget inn, skriver koden under «Bli med i en familie», eller under Mer → Konto og personvern eller Meg → Innstillinger → «Bli med i en annen familie med kode».

- En voksen logger inn med e-post eller Google først. E-posten havner i familielisten, og kan fjernes der som før.
- Et barn med e-post gjør det samme.
- Et barn uten e-post trykker «Jeg er barn» på innloggingssiden. Det krever to ting:
  1. Slå på **Allow anonymous sign-ins** i Supabase → Authentication → Sign In / Providers.
  2. Sett `codeLogin: true` i `js/config.js`, og push.

  Telefonen blir en konto uten e-post i Supabase. Den er med til en forelder trykker «Fjern» ved telefonen under Mer → Familien → Barn → barnet. Logger barnet ut, trengs et nytt tall eller en ny kode. Supabase begrenser hvor mange slike kontoer som kan lages fra samme nettverk (30 i timen som standard, under Authentication → Rate Limits).
- Den som skriver feil kode eller feil tall 10 ganger i løpet av en time, må vente. Det er også en grense på 300 feil forsøk til sammen på 10 minutter. Kodene og tallene teller sammen.

### Koble til telefonen til et barn med et tall (1.22.0)

Barnet trenger ikke vente på en kode. Slik gjør dere:

1. På telefonen til barnet: trykk **Jeg er barn** og **Vis et tall**. Telefonen viser et tall med seks sifre, for eksempel `048 213`.
2. På telefonen til en forelder: Mer → Familien → Barn → barnet → «Telefonen til Mia» → **Skriv inn tall fra barnets telefon**. Skriv tallet og trykk **Koble til**. Barnet er valgt allerede (fra 1.34.0).
3. Telefonen til barnet viser «Kari vil koble telefonen til Familien Berg som Mia». Trykk **Ja, det stemmer**. Da er telefonen med, og den står på kortet til barnet og under «Hvem er med» hos forelderen.

Tallet gjelder i 10 minutter. Etter at en forelder har skrevet det, har telefonen minst 5 minutter på å si ja. «Nytt tall» gir et nytt. Kjenner barnet ikke familien eller navnet, trykker det **Nei**. Da får telefonen et nytt tall, og familien som skrev tallet, får ikke telefonen. Det er derfor telefonen må si ja: et tall med seks sifre kan gjettes, men den som gjetter, kommer ikke inn uten at noen trykker «Ja» på telefonen til barnet. Databasen har bare en hash av tallet. Koden fra 1.10.0 virker fortsatt, under «Jeg har fått en kode».

Tallet krever databasen 1.22.0. Kjør hele `supabase/schema.sql` i SQL Editor etter at denne versjonen er publisert, eller før. Til det er gjort, sier appen at databasen må oppdateres når noen trykker **Vis et tall** eller **Koble til**.

Nye familier er av som standard. Slik lar du alle som logger inn med en bekreftet e-post, opprette sin egen familie. Da får foreldre uten familie valget «Opprett en ny familie» på velkomstsiden.

```sql
update public.app_settings set open_families = true;
```

Kjør det i SQL Editor. Da viser appen «Opprett en ny familie» til den som ikke er med i noen familie, og under Mer → Konto og personvern. Den som oppretter, blir forelder, og barnet som skrives inn, blir det første barnet. Familien starter uten oppgaver. En konto kan opprette høyst 3 familier, og det kan lages høyst 30 nye familier i timen til sammen. Sett verdien til `false` for å stenge igjen. Familiene som finnes, beholdes. KryssAv har den på fra 13. desember 2026.

Åpner du for andre familier, slå på CAPTCHA først. Se under.

### CAPTCHA med Cloudflare Turnstile

Fra 1.11.0 kan innloggingen med e-postkode og med kode fra en voksen ha en sjekk mot roboter. Den er av til `turnstileSiteKey` i `js/config.js` har en verdi. De fleste ser ingenting. Vil Cloudflare at personen trykker, dukker en liten boks opp nederst på skjermen. Google-innloggingen har ingen slik sjekk.

Rekkefølgen er viktig. Lim inn secret key i Supabase før site key er publisert, og stopper Supabase all innlogging med e-post og kode. Feiler Turnstile i nettleseren, sender appen innloggingen uten token. Da virker den så lenge secret key ikke er lagt inn i Supabase, og avvises etterpå.

KryssAv har gjort alle fire stegene: site key ligger i `js/config.js` fra 1.11.0, og secret key er lagt inn i Supabase. Widgeten godtar `kryssav.no`, `www.kryssav.no` og `nilsrle.github.io`. Den siste kan tas bort når ingen bruker den gamle adressen lenger. En eldre versjon av appen sender ikke token, så e-postkoden og koden fra en voksen virker ikke der før 1.11.0 er publisert. Google-innloggingen virker.

1. Cloudflare → Turnstile → Add widget. Legg inn vertsnavnet appen ligger på, for eksempel `kryssav.no`, og `localhost` hvis du tester lokalt. Velg **Managed**.
2. Kopier **site key** inn i `turnstileSiteKey` i `js/config.js`, og push. Site key er offentlig.
3. Vent til GitHub Pages har publisert, og sjekk at du fortsatt kan logge inn med e-postkoden.
4. Supabase → Authentication → Attack Protection. Slå på CAPTCHA, velg **Turnstile by Cloudflare**, og lim inn **secret key**. Secret key skal aldri ligge i repoet.

Vil du slå det av igjen, gjør det i motsatt rekkefølge: først Supabase, så `turnstileSiteKey: ""`.

### Slette et barn eller hele familien

- Et barn: Mer → Familien → Barn, trykk på barnet og «Slett …» nederst. Ukene, utbetalingene, anbudene, sparemålene, kontoene og oppgavene bare barnet har, slettes. Felles oppgaver blir. Har barnet tatt en felles oppgave i en uke som ikke er stengt, blir den ledig for søsknene igjen. Det siste barnet kan ikke slettes alene.
- Hele familien: Mer → Konto og personvern → «Slett hele familien». Skriv familiens navn. Fra 1.12.0 kommer ingen inn i familien lenger, og kodene slettes. I sju dager ser foreldrene «Slettet familie» med «Angre sletting» når de logger inn. Den som trykker, henter tilbake familien med alle som var med. Etter sju dager slettes alt for godt, også kontoene i familien. Det skjer neste gang noen logger inn eller påminnelsen kjører. Kontoene i Supabase blir, men er ikke lenger med i noen familie.
- Fra 1.59 trenger foreldre nett for å hente hele historikken som JSON i skymodus. CSV bruker utbetalingene som allerede er lest. Ta en kopi og sjekk at filen er lagret før du sletter noe.
- Før et barn eller familien slettes, laster telefonen ned alt familien har som en JSON-fil (`kryssav-…-for-sletting.json`), slik som «Last ned» under Mer → Konto og personvern. Et barn kan ikke hentes tilbake i appen, men alt barnet hadde, står i filen.
- En forelder som vil skade, kan fortsatt slette rader én og én. Ta derfor sikkerhetskopi som beskrevet i [docs/sikkerhetskopi.md](docs/sikkerhetskopi.md).

### Personvern

`personvern.html` er personvernerklæringen. Den lenkes fra innloggingen, velkomsten, Mer → Konto og personvern og Meg. Endrer appen hva den lagrer, eller hvilke tjenester den bruker, oppdater både den og «Hva appen lagrer» i `js/render.js`. Datoen står øverst.

## Google-innlogging

1. Gå til https://console.cloud.google.com og lag et prosjekt, eller bruk et du har.
2. APIs & Services → OAuth consent screen. Velg External. Fyll inn appnavnet «KryssAv» og din e-post.
3. Mens appen står i test, legg inn de tre Gmail-adressene som testbrukere. Da slipper du Google-verifisering.
4. APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
5. Under Authorized redirect URIs, legg inn nøyaktig:
   `https://DITT-PROSJEKT.supabase.co/auth/v1/callback`
6. Kopier Client ID og Client secret.
7. I Supabase: Authentication → Sign In / Providers → Google. Lim inn ID og secret, og slå provideren på.
8. Authentication → Providers → Email. La e-post være på, og slå på **Confirm email**. Det er engangskoden Fugl og dere bruker fra hjemskjerm-ikonet. Ikke skru av bekreftelse: ellers kan noen registrere seg selv med en adresse som står i familielisten.
9. Authentication → URL Configuration:
   - Site URL: `https://kryssav.no/`
   - Redirect URLs, én per linje:
     - `https://kryssav.no/`
     - `https://nilsrle.github.io/kryssav/`, til alle har flyttet til kryssav.no
     - `http://127.0.0.1:4173/`
     - `http://localhost:4173/`

   Google-innloggingen og, fra 1.20.3, lenken i e-posten sender tilbake til adressen appen ligger på. Den adressen må stå nøyaktig under Redirect URLs. Ellers sender Supabase til Site URL.

På iPhone:

1. Åpne https://kryssav.no/ i Safari.
2. Trykk **Del** og velg **Legg til på Hjem-skjermen**. Slå på **Åpne som nettapp** hvis du ser valget, og bekreft med **Legg til**.
3. Åpne ikonet. Trykk **Jeg er forelder**, skriv e-posten og trykk **Send innloggingskode**. Skriv koden fra e-posten inn i appen. Ikke trykk på lenken i e-posten hvis den åpner Safari. Lenken virker bare i nettleseren som ba om koden.
4. Google-knappen kan fortsatt havne i Safari, fordi iPhone holder hjemskjerm-appen og Safari adskilt. Bruk koden fra ikonet.

Appen husker i en time hvilken e-post koden ble sendt til. Starter appen på nytt mens personen leser e-posten, står den fortsatt på steget med koden.

Får noen ikke e-postkoden, sier appen hvorfor. Uten egen e-posttjeneste (SMTP) i Supabase sendes koden bare til medlemmer av Supabase-teamet, og appen ber da om Google-innlogging eller en kode fra en voksen. Se OPS-04 i [CODE_REVIEW.md](CODE_REVIEW.md). KryssAv sender koden fra hei@kryssav.no. Se [E-post fra kryssav.no](#e-post-fra-kryssavno).

### Logg inn som forelder

Velg **Jeg er forelder**. Fortsett med Google eller skriv e-postadressen din og trykk **Send innloggingskode**. Du trenger ikke passord. Første gang opprettes kontoen automatisk. Har du fått en invitasjon, må du bruke adressen familien inviterte, også med Google.

- **Allerede med i en familie?** Du kommer rett til familien.
- **Invitert på e-post?** Sjekk familienavnet og rollen før du trykker **Bli med**. Mangler invitasjonen, sjekk adressen på velkomstsiden og velg **Bli med i en familie → Se etter invitasjon**.
- **Fått en familiekode?** Logg inn først. Åpne **Bli med i en familie** og skriv inn koden fra forelderen. Den er forskjellig fra innloggingskoden i e-posten.
- **Først i familien?** Velg **Opprett en ny familie**. Skriv inn familienavnet, ditt navn og navnet på det første barnet. Flere barn og foreldre kan legges til senere.

### Logg inn som barn

Velg **Jeg er barn** og den måten som passer.

- **Vis et tall** når en forelder er sammen med deg. Forelderen åpner Mer → Familien → Barn → ditt navn → **Skriv inn tall fra barnets telefon**. Sjekk navnene på telefonen din før du sier ja.
- **Jeg har fått en kode** når en forelder har laget en engangskode til deg.
- **Logg inn med e-post** når en forelder har invitert e-postadressen din. Google kan også brukes med den samme adressen. Hvis `codeLogin` er av, kommer du rett til e-post og Google.

Når du limer inn innloggingskoden eller telefonen fyller den ut, logges du inn automatisk. Begge kan velge **Bruk en annen e-post** eller be om ny innloggingskode etter ett minutt. På iPhone og iPad med appen på hjemskjermen anbefaler vi å skrive koden i appen. Google eller en lenke kan åpne Safari i stedet.

### Installer KryssAv

På forsiden ligger installasjonsruten under **Slik fungerer KryssAv** når enheten har veiledning eller nettleseren tilbyr installasjon.

- På iPhone og iPad velger du **Vis hvordan**. Legg gjerne til appen i Safari før du logger inn, og logg inn fra ikonet. Se [Apples veiledning](https://support.apple.com/no-no/guide/iphone/iphea86e5236/ios).
- På Android og datamaskin trykker du **Installer KryssAv** når nettleseren tilbyr det. Hvis dialogen ikke åpnes, vises en veiledning for enheten. Se også [Chrome på Android](https://support.google.com/chrome/answer/9658361?hl=no&co=GENIE.Platform%3DAndroid) og [Chrome på datamaskin](https://support.google.com/chrome/answer/9658361?hl=no&co=GENIE.Platform%3DDesktop). Safari på Mac har egen veiledning for Dock.
- **Ikke nå** skjuler ruten på forsiden i denne nettleseren. Etter innlogging finner foreldre den under **Mer** og barn under **Meg → Innstillinger**. Der kan du alltid se hvordan du går frem i nettleseren hvis installasjonsknappen mangler. Ruten vises ikke når du bruker den installerte appen.

E-postadressen må stå i familielisten, og den må være bekreftet. Første gang trykker personen «Bli med» på invitasjonen. En ubekreftet registrering får ikke se oppgavene.

Under valgene på forsiden står det kort hva appen er, for den som lander der uten å vite det. Nederst er en lenke til personvernerklæringen.

### E-postmalene

Appen ber om koden fra e-posten. Standardmalene i Supabase er på engelsk og har bare en lenke, så de må byttes ut. For KryssAv ble det gjort 13. desember 2026. Endrer du malene i Supabase, endre teksten her også.

Supabase → Authentication → Emails → Templates. Lim inn i HTML-feltet, ikke i den visuelle redigeringen.

1. **Magic Link**, som brukes ved vanlig innlogging. Emne: `Koden din til KryssAv: {{ .Token }}`
2. **Confirm signup**, som brukes første gang en e-postadresse logger inn. Emne: `Velkommen til KryssAv! Koden din er {{ .Token }}`. Innholdet er det samme, men overskriften er «Velkommen! Her er koden din».

```html
<div style="font-family: Arial, sans-serif; background: #FAF8F2; padding: 24px; color: #172E2D;">
  <h2 style="margin: 0 0 12px;">Hei! Her er koden din</h2>
  <p style="font-size: 17px; margin: 0 0 16px;">Skriv denne koden i KryssAv:</p>
  <p style="font-size: 36px; font-weight: bold; letter-spacing: 6px; text-align: center; background: #FFFFFF; border: 2px solid #073F3C; border-radius: 12px; padding: 16px; margin: 0 0 16px;">{{ .Token }}</p>
  <p style="font-size: 17px; margin: 0 0 16px;">Koden virker bare én gang og bare en kort stund. Ikke gi den til noen andre.</p>
  <p style="font-size: 14px; color: #4D615F; margin: 24px 0 0;">Bruker du KryssAv i nettleseren på denne maskinen, kan du heller <a href="{{ .ConfirmationURL }}" style="color: #073F3C;">trykke her for å logge inn</a>. Ba du ikke om en kode, kan du se bort fra denne e-posten.</p>
</div>
```

- `{{ .Token }}` er koden, og `{{ .ConfirmationURL }}` er lenken. Begge er den samme engangsnøkkelen, så den som brukes først, gjelder.
- Koden står i emnet, så den vises i varselet på telefonen uten at barnet må åpne e-posten.
- Lenken virker bare i nettleseren som ba om koden. På iPhone åpner den Safari og ikke appen på Hjem-skjerm. Derfor står den liten nederst, for voksne på PC.
- Fargene er petrol, krem og blekk fra [designprofilen](docs/designprofil.md). En e-post kan ikke bruke `css/app.css`, så fargene står i `style=""`. CSP-en i appen gjelder ikke e-post.

### E-post fra kryssav.no

Fra 1.20.1 er hei@kryssav.no appens adresse. Innloggingskodene sendes derfra, og personvernerklæringen ber folk skrive dit. Postkassen ligger hos Netim, og DNS for kryssav.no ligger i Cloudflare.

Slik sender Supabase kodene fra hei@kryssav.no:

1. Supabase → Authentication → Emails → SMTP Settings. Slå på Enable custom SMTP.
2. Sender email: `hei@kryssav.no`. Sender name: `KryssAv`.
3. Host: `mail1.netim.hosting`. Port: `465`. Username: `hei@kryssav.no`.
4. Password: passordet til postkassen. Samme passord brukes av GitHub Actions i `NETIM_SMTP_PASSWORD` for [varsler om tilbakemeldinger](docs/tilbakemelding.md). Oppdater begge ved passordbytte. Hold passordet ute av kode, logger og chat.
5. Lagre. Logg inn med en e-postadresse som ikke er med i Supabase-teamet, og sjekk at koden kommer frem.
6. Åpne e-posten i Gmail → Vis original. SPF, DKIM og DMARC skal stå som PASS. Står DKIM ikke som PASS, se under.

Hvor mange e-poster Supabase sender i timen, står under Authentication → Rate Limits.

Postene for e-post i DNS (Cloudflare → kryssav.no → DNS):

- MX: `mx1.netim.net` og `mx2.netim.net`, fra Netim. De tar imot e-post til hei@kryssav.no.
- SPF: `v=spf1 ip4:185.26.104.0/22 ~all`, fra Netim. Det kan bare være én SPF-post. Skal en tjeneste til sende som kryssav.no, legges den inn i den samme posten.
- DKIM: gir Netim en DKIM-post for postkassen, legg den inn i Cloudflare. Netim kan ikke legge inn poster selv når DNS ligger i Cloudflare.
- DMARC: `_dmarc` med `v=DMARC1; p=none; rua=mailto:hei@kryssav.no`. Den stopper ingenting ennå, men rapportene kommer til hei@kryssav.no. Når SPF og DKIM står som PASS i rapportene, strammes den inn til `p=quarantine` og så `p=reject`. Da kan ingen andre sende e-post som ser ut til å komme fra kryssav.no.

## Varsling og påminnelse

Fra 1.30.0 kan de voksne få varsler på telefonen (versjon 1 av varsler). Fra 1.31.0 kan barna også få varsler (versjon 2). Fra 1.32.0 kommer påminnelsen som varsel (versjon 3). Til og med 1.28.1 gikk varslene gjennom appen ntfy, men ingen tok det i bruk, så det ble fjernet i 1.29.0.

Påminnelsen:

1. Standard påminnelse er tirsdag klokken 18, norsk tid, under Mer → Varsler. En forelder kan gi et barn en annen tid under Mer → Familien → Barn, og barnet kan velge selv under Meg → Innstillinger.
2. Barnet får påminnelsen på sin egen telefon, på dagen og klokkeslettet som gjelder for barnet, og på siste dag i uken, når noe ikke er sendt inn. Søsken og de voksne får den ikke.
3. Er en ukelønn ikke markert som betalt dagen etter, får de voksne med varsler på en påminnelse på klokkeslettet under Mer → Varsler. Har familien mer enn én voksen, står det hvem som skal betale.
4. Påminnelsen kommer når jobben kjører, fra klokkeslettet og inntil to timer etter. Hver påminnelse kommer høyst én gang. Har barnet ikke slått på varsler, merkes den ikke, så barnet får den hvis varsler slås på senere samme dag.
5. Reglene står i `js/logic.js` (`reminderPlan` og `payerReminders`) og i [docs/regler.md](docs/regler.md).

### Varsler på telefonen (1.30.0)

Varslene går som Web Push, rett fra Supabase til telefonen, uten en egen app. Apple, Google, Mozilla eller Microsoft leverer dem, etter hvilken telefon og nettleser det er. Innholdet er kryptert, så de kan ikke lese det.

Hvem som får hva (versjon 1 fra 1.30.0, versjon 2 fra 1.31.0 og versjon 3 fra 1.32.0):

- De voksne som har slått på varsler, får varsel når et barn sender inn uken («Ola har sendt inn uken», «3 oppgaver venter på godkjenning.»), sender et anbud («Nytt anbud fra Ola») eller svarer på et motbud («Ola sa ja til motbudet»). Trykk på varselet, så åpnes Godkjenn i riktig familie.
- Barna slår på varsler under Meg → Innstillinger, på sin egen telefon. Et barn får varsel når uken er godkjent («Uken er godkjent», «Så fint! Du fikk 30 kr.»), når en oppgave er sendt tilbake («Se på oppgaven igjen», «Gjelder: Oppvask. Les beskjeden i appen, rett det og send inn på nytt.»), og når en voksen svarer på et anbud: ja, motbud, nei eller avlyst. Trykk på varselet, så åpnes Oppgaver eller Ekstra. En beskjed eller takk fra de voksne står aldri i varselet, bare at den finnes. Søsken og de voksne får ikke barnets varsler.
- «Send testvarsel» går bare til telefonene til den som trykker, voksen eller barn.
- Påminnelsen til barnet («En liten påminnelse» eller «Siste dag i uken», fra 1.32.0) går bare til barnet. Trykk på varselet, så åpnes Oppgaver.
- Påminnelsen om ukelønn som ikke er betalt («Ukelønn som ikke er betalt», «Ola venter på 120 kr. Nils skal betale. Trykk «Marker som betalt» i appen når pengene er sendt.», fra 1.32.0) går til alle de voksne som har slått på varsler. Trykk på betalingspåminnelsen, så åpnes Penger.

Slik settes det opp, én gang:

1. Lag nøklene på din egen maskin, i mappen med repoet:

   ```bash
   node scripts/vapid-keys.mjs
   ```

   Skriptet skriver `VAPID_PUBLIC_KEY=` og `VAPID_PRIVATE_KEY=`. Den private nøkkelen er hemmelig. Den skal bare inn i Supabase, aldri i repoet, i en chat eller i `js/config.js`.
2. Supabase → Edge Functions → Secrets: legg inn `VAPID_PUBLIC_KEY` og `VAPID_PRIVATE_KEY`. Valgfritt: `VAPID_SUBJECT`, en `mailto:`-adresse tjenestene kan kontakte. Standard er `mailto:hei@kryssav.no`.
3. Legg ut funksjonen `send-push` med filene i `supabase/functions/send-push/`, uten JWT-sjekk hos Supabase. Funksjonen sjekker selv at den som kaller, er logget inn, eller er påminnelsesjobben med service-nøkkelen (fra 1.32.0):

   ```bash
   supabase functions deploy send-push --no-verify-jwt
   ```

   Legger du den ut fra Supabase-sidene, slå av «Verify JWT» under funksjonens innstillinger.
4. Kjør `supabase/schema.sql` i Supabase → SQL Editor.
5. Lim inn den offentlige nøkkelen i `vapidPublicKey` i `js/config.js`, og push til `main`. Den offentlige nøkkelen er laget for å ligge i nettleseren.
6. Hver voksen åpner Mer → Varsler på sin telefon og trykker **Slå på varsler på denne telefonen**, og så **Send testvarsel**. Barna gjør det samme under Meg → Innstillinger (fra 1.31.0). På iPhone og iPad må appen ligge på Hjem-skjermen først (iOS 16.4 eller nyere). Åpne den derfra.

KryssAv har gjort steg 1 til 5: nøklene er laget og ligger i Supabase, `send-push` er lagt ut, databasen er 1.31.0, og den offentlige nøkkelen står i `js/config.js`. For påminnelsen (1.32.0) må `send-push` legges ut på nytt og `schema.sql` kjøres. Telefonene henter `config.js` fra nettet først, så nøkkelen kommer frem uten en ny versjon av appen. Det som gjenstår, er steg 6 på hver telefon.

Slik virker det:

- Databasen legger varselet i en kø (`push_outbox`) i samme transaksjon som det barnet eller den voksne gjorde. Det skjer bare når mottakeren har slått på varsler: en voksen i familien, eller barnet selv.
- Appen ber funksjonen `send-push` sende køen. Påminnelsesjobben gjør det samme hver gang den kjører, med service-nøkkelen (fra 1.32.0). Funksjonen tar ingen data fra den som kaller. Den henter køen med service-nøkkelen, krypterer hvert varsel for hver telefon og sender det. Svarer tjenesten at telefonen er borte, sletter den telefonen.
- Et varsel som ikke er sendt etter et døgn, slettes. Det samme gjør telefonene til en konto som ikke har vært med i noen familie på et døgn.
- Loggen til funksjonen har bare antall og statuskoder, aldri tekst, navn eller adresser.
- Bytter du nøkler, slås varsler av på alle telefonene neste gang appen åpnes. Da må hver voksen og hvert barn trykke «Slå på varsler» igjen.

Står det «Testvarselet ble ikke sendt. Funksjonen som sender varsler, svarer ikke ennå.», er funksjonen ikke lagt ut, nøklene mangler i Supabase, eller «Verify JWT» er på. Står det «Tjenesten for varsler tok ikke imot testvarselet», svarte Apple, Google, Mozilla eller Microsoft med en feil, for eksempel fordi nøklene i Supabase ikke er de samme som i `js/config.js`. Se loggen under Edge Functions → send-push. Den har statuskodene.

Påminnelsesjobben sender påminnelsene (fra 1.32.0), stenger uker som er over, sender inn det som er huket av når familien har valgt det, og sletter familier for godt sju dager etter at de ble slettet. Det skjer også når ingen åpner appen. For at den skal gå:

1. GitHub-repoet → Settings → Secrets and variables → Actions.
2. Legg inn `SUPABASE_URL`. Det er Project URL, den samme som i `js/config.js`, for eksempel `https://xxxx.supabase.co`. Står det `/rest/v1/` til slutt, virker den også.
3. Legg inn `SUPABASE_SERVICE_ROLE_KEY` fra Supabase → Project Settings → API Keys. Det er den eldre `service_role`-nøkkelen eller en secret-nøkkel (`sb_secret_...`). Dette er den hemmelige nøkkelen. Den skal bare ligge her, aldri i `js/config.js`. Supabase slutter å godta den eldre `service_role`-nøkkelen i løpet av 2026. Bytt til en secret-nøkkel før det. Jobben sender en secret-nøkkel bare i `apikey`, slik Supabase vil ha den, og `send-push` godtar begge.
4. Sett opp workeren i Cloudflare som starter oppdraget «Påminnelse» to ganger i timen. Se [Start påminnelsen fra Cloudflare](#start-påminnelsen-fra-cloudflare). GitHub har også en plan, 17 og 47 minutter over hver time, men GitHub starter planlagte oppdrag når det passer GitHub. I desember 2026 ble det bare én eller to kjøringer i døgnet. Planen er derfor bare en reserve.
5. Du kan også kjøre oppdraget manuelt med Run workflow. Valget «test» brukes ikke fra 1.29.0. Det står der fordi workeren sender det.

Uten disse hemmelighetene feiler hver kjøring i Actions med rødt, så det synes. Er repoet offentlig, kan alle lese loggen. Den har bare tall: familier og barn, påminnelser i kø, varsler sendt og feilet, og familier som er slettet for godt. Aldri navn, id-er eller hvorfor et barn ikke fikk påminnelse. Feiler et kall til Supabase, står bare funksjonen, HTTP-statusen og feilkoden der, for eksempel `rpc/maintain_periods → 403 (42501)`, aldri svaret fra Supabase.

Fra 1.14.0 lagrer hver kjøring når den kjørte. Under Mer → Varsler står «Påminnelsen kjørte sist 5. desember kl. 14.08» (for eksempel). Er det mer enn tre timer siden, får foreldrene en gul stripe øverst. Da sendes ingen påminnelser, og uker som er over, stenges ikke før barnet åpner appen. Se under Actions i GitHub og under workerens cron-kjøringer i Cloudflare. Et utløpt token er en mulig grunn.

To kjøringer går aldri samtidig. Fra 1.20.0 stopper GitHub en kjøring etter 10 minutter. En vanlig kjøring tar under et halvt minutt. Før kunne en kjøring som hang, holde alle de neste tilbake i seks timer.

Feiler kjøringen, står årsaken i loggen på linjen med rødt merke:

- «Adressen i SUPABASE_URL ser feil ut»: lim inn Project URL på nytt.
- «Supabase avviste nøkkelen»: `SUPABASE_SERVICE_ROLE_KEY` er den offentlige nøkkelen eller skrevet feil.
- «Service-nøkkelen får ikke lese tabellene» eller «Databasen er ikke oppdatert»: kjør hele `supabase/schema.sql` på nytt i Supabase → SQL Editor.
- «Sendefunksjonen avviste nøkkelen (send-push → 401)»: legg ut `send-push` fra 1.32.0 på nytt. En eldre `send-push` godtar bare innloggede brukere.
- En gul advarsel «Påminnelsene er ikke sendt»: databasen er eldre enn 1.32.0. Kjør `schema.sql`. «Varslene er ikke sendt nå (send-push → 503)»: VAPID-nøklene mangler i Supabase.

### Start påminnelsen fra Cloudflare

GitHub starter planlagte oppdrag sent eller ikke i det hele tatt (OPS-03 i [CODE_REVIEW.md](CODE_REVIEW.md)). En liten Cloudflare Worker starter derfor oppdraget «Påminnelse» 8 og 38 minutter over hver time. Workeren ber bare GitHub kjøre oppdraget. Påminnelsen kjører fortsatt i GitHub Actions, og nøkkelen til Supabase ligger bare der. Cloudflares gratisplan holder, og kontoen fra Turnstile kan brukes.

Sett den opp når 1.14.0 er på `main`. Før det tar ikke oppdraget imot starten fra workeren.

1. Lag et token i GitHub: profilbildet → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.
   - Gi det et navn, for eksempel «KryssAv påminnelse», og en utløpsdato. Skriv datoen i kalenderen. Når tokenet er utløpt, stopper påminnelsen, og foreldrene får den gule stripen etter tre timer.
   - Repository access: «Only select repositories», og velg bare dette repoet.
   - Repository permissions: «Actions: Read and write». Ingenting annet. «Metadata: Read-only» kommer med av seg selv.
   - Kopier tokenet. Det vises bare én gang.
2. Cloudflare → Workers & Pages → Create application → Start with Hello World!. Kall den `kryssav-paminnelse`, og trykk Deploy. Navnet står også i `worker/wrangler.jsonc`. Bruker du Wrangler, må navnet der være det samme som i Cloudflare. Ellers får du to workere, og påminnelsen starter to ganger.
3. Trykk Edit code. Erstatt alt med innholdet i [`worker/remind.js`](worker/remind.js), og trykk Deploy. Trykk Raw på GitHub for å kopiere filen uten linjenumre.
4. I workeren: Settings → Variables and Secrets → Add. Velg typen Secret, skriv navnet `GITHUB_TOKEN`, og lim inn tokenet. Lagre. Heter repoet noe annet enn `nilsrle/kryssav`, legg også inn `GITHUB_REPO` som tekst, for eksempel `eier/repo`.
5. Under Settings, legg til en Cron Trigger med `8,38 * * * *`. Det er 8 og 38 minutter over hver time.
6. Valgfritt: under Settings → Domains & Routes, trykk på workers.dev og Preview URLs og velg Disable. Workeren trenger ingen adresse. Står adressen på, svarer den bare 404 og starter ingenting.
7. Vent til neste halvtime. Under Actions i GitHub skal det komme en kjøring av «Påminnelse» med «workflow_dispatch». I appen står det under Mer → Varsler når påminnelsen kjørte sist.

Menyene i Cloudflare kan hete litt annerledes enn her. Bruker du Wrangler, ligger oppsettet i [`worker/wrangler.jsonc`](worker/wrangler.jsonc): kjør `npx wrangler deploy` og `npx wrangler secret put GITHUB_TOKEN` i mappen `worker`. `compatibility_date` i filen er den samme som i Cloudflare. Endre den bare med vilje, og test workeren etterpå.

Svarer GitHub med en feil, blir cron-kjøringen rød i Cloudflare, og feilen står i workerens logg med HTTP-statusen og hva som er galt:

- 401: tokenet er feil eller utløpt. Lag et nytt, og lagre det som `GITHUB_TOKEN`.
- 403 eller 404: tokenet mangler «Actions: Read and write» på repoet, eller `GITHUB_REPO` er feil.
- 422: `main` har ikke `reminder.yml` fra 1.14.0 eller nyere.

Tokenet kan starte, avbryte og slette kjøringer i dette repoet, men ikke lese hemmelighetene eller endre koden. Lekker tokenet, slett det i GitHub og lag et nytt.
## Endre oppgaver, beløp og ukeplan

Alt gjøres i appen, på en telefon som er logget inn som forelder. Endrer noen noe på en annen telefon mens du skriver i et skjema eller lagrer, lastes endringen inn når du er ferdig. Det du har skrevet, blir stående. Under Mer → Konto og personvern står «Innlogget som … · Forelder». Er du ikke innlogget, står det «Prøvemodus · lagres bare her» i en gul stripe øverst. Beløpet skrives som et helt tall. Trykk Lagre. Kommer det en rød melding, ble beløpet ikke skrevet til Supabase. Etter en ny versjon: lukk hjemskjerm-appen helt og åpne den igjen, så telefonen ikke bruker et gammelt eksemplar.

## Sikkerhetskopi

Alt familien har lagt inn, også det barna har til gode, ligger bare i Supabase. På gratisplanen tar ikke Supabase en kopi du kan laste ned. Ta en egen kopi en gang i uken og legg den et privat sted, aldri i repoet. Hvordan står i `docs/sikkerhetskopi.md`, sammen med hvordan du legger den tilbake.

Hvis beløpet i databasen ikke endrer seg, kjør `docs/diagnose.sql` i Supabase → SQL Editor. Der må `auth_user_id` være lik `member_user_id`, og `member_email` må være helt lik `allowed_email`, med rollen `parent` i begge. Appen kan vise forelder fra `members` selv om databasen ikke gir den rollen ved skriving. Da oppdateres ingen rad, og den nye versjonen sier ifra.

- Oppgaver: med flere barn velger du barnet med kortet øverst. Listen viser barnets oppgaver og de felles. Trykk «Endre rekkefølge» for pilene opp og ned, og «Ferdig» når du er ferdig. Trykk på raden for å endre navn, hvem som gjør oppgaven, betaling og antall ganger. Ikonet kan byttes ved å trykke på det. Bruk «Sjekkliste» for punkter barnet må krysse av og «Forklaring og bilde» for valgfri hjelp. Like kopier står på én rad, og pilene flytter hele raden. Blir det færre ganger, spør appen først. Legg til nederst. Nye oppgaver hører til barnet som er valgt.
- Hverdagsplikter ligger under oppgavene. Trykk på en plikt for å endre navnet eller hvem den gjelder: ett barn eller alle barna. Skriv en ny under «Ny hverdagsplikt» og trykk «Legg til». Er listen tom, står det hva en hverdagsplikt er (fra 1.28.1).
- Mer har tre valg. Familien samler barn, foreldre og felles innstillinger. Varsler gjelder telefonen og påminnelser. Konto og personvern har blant annet eksport og sletting. Logg ut og familievelgeren ligger på Mer.
- Uker: «Denne uken» står øverst. Under står «Betaling denne uken» og tidligere uker. Linjen under datoene sier statusen med tall, for eksempel «Delvis · 2 godkjent, 5 ikke gjort · 150 kr» (fra 1.28.0). Åpne uken for oppgavene. Hvem som betaler akkurat den uken, står nederst.

Trykk på «?» ved en overskrift for å se forklaringen.

Ikon: velg et av ikonene, eller «Auto». Med «Auto» gjetter appen ut fra navnet, for eksempel et badekar for «Vask badet» og en tallerken for oppvask. Finner den ingenting, blir det en stjerne. Et oppdrag barnet har foreslått, har alltid en lyspære.

Valggruppe: skriv samme gruppenavn på oppgavene barnet kan velge mellom, og hvor mange det skal velge. Tallet du lagrer, gjelder alle oppgavene i gruppen. La feltet stå tomt hvis oppgaven alltid skal med.

Et nytt barn starter med uken det er i nå. Setter du første dag tilbake i tid for å treffe samværet, lages ingen gamle uker. Kommer barnet fredag og drar fredag uken etter, er begge fredagene med i uken: velg fredag som første dag og fredagen etter som siste dag. Flytter du første dag, flytter siste dag med, så uken er like lang. Er uken lengre enn tiden mellom to uker, står det med rødt under feltene, og Lagre sier ifra.

## Navnet KryssAv

Appen het Fugleappen til og med 1.15.0. Fra 1.16.0 heter den KryssAv. Navnet står i fanen i nettleseren, under ikonet på hjemskjermen, øverst på innloggingssiden, i personvernerklæringen og i navnet på filene som lastes ned. Maskoten heter fortsatt fuglen.

Navnene brukerne ikke ser, er også byttet, fordi ingen brukte appen ennå:

- Det som lagres på telefonen, heter `kryssav-v1`, `kryssav-familie`, `kryssav-barn`, `kryssav-rolle` og `kryssav-sett-utbetaling`. Det som var lagret under de gamle `fugl-`-navnene, blir ikke flyttet. Prøvedata og valgt familie og barn er derfor borte første gang 1.16.0 åpnes. Innloggingen blir stående, fordi Supabase lagrer den under sitt eget navn.
- Hurtigbufferen heter `kryssav-v…`. De gamle `fugl-v…`-cachene slettes.
- Oppsettet i `js/config.js` heter `window.KRYSSAV_CONFIG`.
- Eksportfilene har formatet `kryssav-eksport`.
- Nye emner i ntfy begynte med `kryssav-`. ntfy er fjernet fra 1.29.0.
- Workeren i `worker/wrangler.jsonc` heter `kryssav-paminnelse`.

Repoet het `fugl-arbeidsliste` til og med 1.18.0. Fra 1.18.1 heter det `kryssav`, se [Ny adresse](#ny-adresse). Databasen bruker fortsatt `fugl.` i noen interne innstillinger. Barnet Fugl har id-en `fugl`.

Dette må du endre selv:

1. Google Cloud: velg prosjektet øverst, åpne ☰ → APIs & Services → OAuth consent screen (i nyere utgaver Google Auth Platform) → Branding. Skriv «KryssAv» i App name, og trykk Save. Navnet står på Googles side der brukeren gir appen tilgang. Når brukeren velger konto, viser Google ofte Supabase-adressen (`…supabase.co`) i stedet.
2. Supabase → Authentication → Emails: står Fugleappen i emnet eller teksten i en av e-postene, bytt det til KryssAv.
3. Workeren `fugleappen-paminnelse` i Cloudflare virker som før, og navnet vises ingen steder. Vil du ha det nye navnet, åpne workeren → Settings. Kan navnet endres der, skriv `kryssav-paminnelse`, og lim inn `worker/remind.js` på nytt. Ellers lag en ny worker med stegene i [Start påminnelsen fra Cloudflare](#start-påminnelsen-fra-cloudflare). Den trenger et nytt token, fordi Cloudflare ikke viser det gamle. Når den nye har startet påminnelsen, slett den gamle workeren og det gamle tokenet. La aldri begge stå, for da starter påminnelsen to ganger.
4. På iPhone står det gamle navnet under ikonet til appen legges på Hjem-skjerm på nytt. Det må gjøres uansett, fordi adressen er ny fra 1.18.1. Se [Ny adresse](#ny-adresse).

## Ny adresse

Fra 1.24.2 ligger appen på https://kryssav.no/ . Før lå den på https://nilsrle.github.io/kryssav/, og til og med 1.18.0 på `https://nilsrle.github.io/fugl-arbeidsliste/`.

### Flyttingen til kryssav.no (1.24.2)

Appen publiseres som før. En merge til `main` starter «Publiser til GitHub Pages», og et par minutter etter ligger den nye versjonen på kryssav.no. Det eneste nye er domenet i innstillingene for Pages og postene i DNS.

Den gamle adressen sender videre til https://kryssav.no/ . Innloggingen flytter ikke med, fordi nettleseren lagrer den per adresse. Alle må logge inn på nytt. Varslene i ntfy og påminnelsen fra Cloudflare virker som før, fordi de ikke er knyttet til adressen. E-posten til hei@kryssav.no virker som før, fordi postene for e-post ikke endres.

Dette gjøres én gang, i denne rekkefølgen. Gjør det en kveld når ingen bruker appen. Fra punkt 4 til sertifikatet er klart, kan appen være utilgjengelig. Det tar vanligvis under en time, men GitHub sier opptil et døgn.

1. **Verifiser domenet hos GitHub.** Kontoen (ikke repoet) → Settings → Pages → Verified domains → Add a domain → `kryssav.no`. GitHub viser en TXT-post. Legg den inn i Cloudflare → kryssav.no → DNS, og trykk Verify. La posten stå. Da kan ingen annen konto ta domenet i bruk.
2. **Supabase** → Authentication → URL Configuration. Sett Site URL til `https://kryssav.no/`. Under Redirect URLs, legg til `https://kryssav.no/`. La `https://nilsrle.github.io/kryssav/` stå til alle har flyttet. Ellers sender Google-innloggingen og lenken i e-posten til feil sted. Koden i e-posten virker uansett.
3. **DNS i Cloudflare** → kryssav.no → DNS. Slett de to A-postene som peker til parkeringen hos Netim (`kryssav.no` og `www`). Legg inn disse, alle med «DNS only» (grå sky):
   - `kryssav.no`, A: `185.199.108.153`, `185.199.109.153`, `185.199.110.153` og `185.199.111.153`
   - `kryssav.no`, AAAA: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153` og `2606:50c0:8003::153`
   - `www`, CNAME: `nilsrle.github.io`

   Rør ikke MX, SPF, DMARC eller TXT-posten fra GitHub.
4. **Domenet i repoet.** `nilsrle/kryssav` → Settings → Pages → Custom domain → `kryssav.no` → Save. Vent til GitHub sier at DNS er i orden. Sertifikatet kommer etter noen minutter, av og til senere. Kryss så av for **Enforce HTTPS**. `www.kryssav.no` sender selv videre til `kryssav.no`.
5. **Google Cloud** → OAuth consent screen (Branding). Sett hjemmesiden til `https://kryssav.no/` og personvernlenken til `https://kryssav.no/personvern.html`. Innloggingen virker også uten, fordi Google sender tilbake til Supabase og ikke til appen.
6. **Turnstile** godtar allerede `kryssav.no` og `www.kryssav.no`. Ingenting å gjøre.
7. **Test** på https://kryssav.no/ : e-postkoden, Google, koden for barn, at en endring vises på den andre telefonen, og et varsel. Åpne også https://nilsrle.github.io/kryssav/ i en telefon som har appen fra før, og sjekk at den havner på kryssav.no.
8. **Hver telefon:** slett ikonet på Hjem-skjerm, åpne https://kryssav.no/ i Safari og legg appen på Hjem-skjerm på nytt. Logg inn, og velg barn eller voksen igjen. Barna trenger en ny kode fra en voksen. Ikonet med den gamle adressen åpner kryssav.no i et nettleservindu, og der er ingen logget inn.

Har en telefon appen fra den gamle adressen, henter service workeren siden fra nettet først og blir sendt videre. Svarer ikke nettet innen 3 sekunder, viser den kopien på den gamle adressen. Den virker, men neste gang med nett havner telefonen på kryssav.no.

Cloudflare-proxyen (oransje sky) er av. Da lager og fornyer GitHub sertifikatet selv, og en ny versjon kommer ut med en gang. Svarhodene fra SEC-09 i [CODE_REVIEW.md](CODE_REVIEW.md) krever proxyen og kommer i en egen versjon. Legg da bare faste hoder i Cloudflare, for eksempel `frame-ancestors`, HSTS og `nosniff`. CSP-en med hashen av importkartet blir i `index.html`, fordi hashen endres i hver versjon.

Når ingen bruker den gamle adressen lenger: slett `https://nilsrle.github.io/kryssav/` fra Redirect URLs i Supabase og `nilsrle.github.io` fra Turnstile.

### Fra fugl-arbeidsliste til kryssav (1.18.1)

Repoet het `nilsrle/fugl-arbeidsliste` til og med 1.18.0. Det heter nå `nilsrle/kryssav`, og appen lå på https://nilsrle.github.io/kryssav/ til 1.24.2. Den gamle adressen gir «404» fra GitHub, og den sender ikke videre. I nettleseren blir innloggingen og det som er lagret med, fordi begge adressene ligger under `nilsrle.github.io`. På iPhone har hver app på Hjem-skjerm sin egen lagring, så der må dere logge inn på nytt med koden fra e-posten. Varslene i ntfy virker som før, fordi emnene ikke er knyttet til adressen.

Dette må du gjøre én gang:

1. Supabase → Authentication → URL Configuration. Sett Site URL til `https://nilsrle.github.io/kryssav/`. Under Redirect URLs, legg til `https://nilsrle.github.io/kryssav/` og slett `https://nilsrle.github.io/fugl-arbeidsliste/`. Ellers sender Google-innloggingen og lenkene i e-posten til den gamle adressen. Koden i e-posten virker som før.
2. Hver telefon: slett ikonet på Hjem-skjerm, åpne https://nilsrle.github.io/kryssav/ og legg appen på Hjem-skjerm på nytt. Logg inn, og velg barn eller voksen igjen. Ikonet med den gamle adressen viser bare «404».
3. Cloudflare: workeren starter `nilsrle/kryssav` fra 1.18.1. Har du lagt inn `GITHUB_REPO` under Settings → Variables and Secrets, sett den til `nilsrle/kryssav` eller slett den. Lim så inn `worker/remind.js` på nytt, og trykk Deploy. Tokenet trenger ikke endres, fordi GitHub kjenner igjen repoet etter at det har fått nytt navn.
4. Google Cloud trenger ingen endring. Google sender tilbake til Supabase, ikke til appen.

## Utseende og logo

Fra 1.17.0 følger appen designprofilen i [docs/designprofil.md](docs/designprofil.md): petrol til knapper og avkrysning, oransje til små fremhevinger, krem bakgrunn, blekk til tekst, skriften DM Sans og logoen med fuglen som et kryss. Fuglen i appen er den samme som i logoen, med de samme antrekkene som før.

- Farger, skriftstørrelser, avstander og hjørner endres i `:root` øverst i `css/app.css`. Designprofilen har kontrasten for hver farge og sier hva mer som må endres sammen med dem.
- Det nye ikonet på hjemskjermen kommer på iPhone først når appen legges på Hjem-skjerm på nytt. På Android kan Chrome bytte det selv etter en stund.

## Flytte til Vercel eller Netlify

Siden har ingen absolutte stier, og byggesteget bare kopierer filer. Du kan koble det samme repoet til Vercel eller Netlify med byggekommandoen `node scripts/build-site.mjs _site` og publiseringsmappen `_site`. Publiser ikke rotmappen, for da kommer README, SQL og testene med.

Etterpå:

1. Sett den nye adressen som Site URL i Supabase.
2. Legg den nye adressen inn under Redirect URLs. Behold GitHub Pages-adressen til du er ferdig med flyttingen.
3. Google-klienten peker fortsatt bare på Supabase (`.../auth/v1/callback`). Den trenger ikke ny adresse.
4. Du kan skru av GitHub Pages-oppdraget hvis du ikke lenger vil publisere der. Påminnelses-oppdraget kan bli stående.

## Videre endringer

Les `AGENTS.md` før du endrer noe. Der står arkitektur, filkart, dataflyt og reglene agenten må følge. Lengre forklaring av skjema og lagring ligger i `docs/arkitektur.md`. Oppdater README, `docs/regler.md` og `CHANGELOG.md` i samme endring når oppførselen endres.

Siste kodegjennomgang står i [CODE_REVIEW.md](CODE_REVIEW.md), med funn og en handlingsplan. Forslag til ny funksjonalitet, med kilder, står i [docs/funksjonsforslag.md](docs/funksjonsforslag.md).
