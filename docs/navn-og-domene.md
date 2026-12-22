# Navn, domene og tidligere flyttinger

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
3. Workeren `fugleappen-paminnelse` i Cloudflare virker som før, og navnet vises ingen steder. Vil du ha det nye navnet, åpne workeren → Settings. Kan navnet endres der, skriv `kryssav-paminnelse`, og lim inn `worker/remind.js` på nytt. Ellers lag en ny worker med stegene i [Start påminnelsen fra Cloudflare](oppsett.md#start-påminnelsen-fra-cloudflare). Den trenger et nytt token, fordi Cloudflare ikke viser det gamle. Når den nye har startet påminnelsen, slett den gamle workeren og det gamle tokenet. La aldri begge stå, for da starter påminnelsen to ganger.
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

Cloudflare-proxyen (oransje sky) er av. Da lager og fornyer GitHub sertifikatet selv, og en ny versjon kommer ut med en gang. Ekstra svarhoder kan settes dersom proxyen aktiveres. Legg da bare faste hoder i Cloudflare, for eksempel `frame-ancestors`, HSTS og `nosniff`. CSP-en med hashen av importkartet blir i `index.html`, fordi hashen endres i hver versjon.

Når ingen bruker den gamle adressen lenger: slett `https://nilsrle.github.io/kryssav/` fra Redirect URLs i Supabase og `nilsrle.github.io` fra Turnstile.

### Fra fugl-arbeidsliste til kryssav (1.18.1)

Repoet het `nilsrle/fugl-arbeidsliste` til og med 1.18.0. Det heter nå `nilsrle/kryssav`, og appen lå på https://nilsrle.github.io/kryssav/ til 1.24.2. Den gamle adressen gir «404» fra GitHub, og den sender ikke videre. I nettleseren blir innloggingen og det som er lagret med, fordi begge adressene ligger under `nilsrle.github.io`. På iPhone har hver app på Hjem-skjerm sin egen lagring, så der må dere logge inn på nytt med koden fra e-posten. Varslene i ntfy virker som før, fordi emnene ikke er knyttet til adressen.

Dette må du gjøre én gang:

1. Supabase → Authentication → URL Configuration. Sett Site URL til `https://nilsrle.github.io/kryssav/`. Under Redirect URLs, legg til `https://nilsrle.github.io/kryssav/` og slett `https://nilsrle.github.io/fugl-arbeidsliste/`. Ellers sender Google-innloggingen og lenkene i e-posten til den gamle adressen. Koden i e-posten virker som før.
2. Hver telefon: slett ikonet på Hjem-skjerm, åpne https://nilsrle.github.io/kryssav/ og legg appen på Hjem-skjerm på nytt. Logg inn, og velg barn eller voksen igjen. Ikonet med den gamle adressen viser bare «404».
3. Cloudflare: workeren starter `nilsrle/kryssav` fra 1.18.1. Har du lagt inn `GITHUB_REPO` under Settings → Variables and Secrets, sett den til `nilsrle/kryssav` eller slett den. Lim så inn `worker/remind.js` på nytt, og trykk Deploy. Tokenet trenger ikke endres, fordi GitHub kjenner igjen repoet etter at det har fått nytt navn.
4. Google Cloud trenger ingen endring. Google sender tilbake til Supabase, ikke til appen.

## Utseende og logo

Fra 1.17.0 følger appen designprofilen i [docs/designprofil.md](designprofil.md): petrol til knapper og avkrysning, oransje til små fremhevinger, krem bakgrunn, blekk til tekst, skriften DM Sans og logoen med fuglen som et kryss. Fuglen i appen er den samme som i logoen, med de samme antrekkene som før.

- Farger, skriftstørrelser, avstander og hjørner endres i `:root` øverst i `css/app.css`. Designprofilen har kontrasten for hver farge og sier hva mer som må endres sammen med dem.
- Det nye ikonet på hjemskjermen kommer på iPhone først når appen legges på Hjem-skjerm på nytt. På Android kan Chrome bytte det selv etter en stund.
