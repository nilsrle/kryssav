# Kodegjennomgang: KryssAv, sikkerhet, drift og kodekvalitet

**Nyere gjennomgang av ytelse og forenkling** · [Teknisk plan 1.54–1.60](docs/teknisk-plan.md), basert på 1.53.

| | |
| --- | --- |
| Dato | 12. desember 2026 |
| Versjon | `main` på commit `3c4ffa9` (1.20.1). Produksjonsdatabasen er 1.20.0. |
| Omfang | Hele appen, med vekt på sikkerhet: tilgangsreglene og funksjonene i Supabase, nøkler og hemmeligheter, innlogging og sesjon, adresser for innlogging, grenser mot misbruk, svarhoder og CSP, hosting på GitHub Pages, Cloudflare og domenet kryssav.no, arbeidsflytene i GitHub Actions, kodekvalitet og ytelse. |
| Metode | Lest koden, `supabase/schema.sql` og arbeidsflytene. Spørringer mot produksjonsdatabasen, bare lesing. Supabase sine sikkerhetsråd (advisors). Søkt gjennom Git-historikken etter nøkler. Sjekket i Chromium at CSP-en fra 1.20.2 slipper til det appen trenger og stopper resten. |
| Ikke gjort | Ingen skriving i produksjonsdatabasen, ingen aktive sikkerhetstester og ingen lasttester mot produksjonen. Innstillingene i Supabase Auth, Turnstile og GitHub er bare delvis sett. |
| Rettet | SEC-09 (delvis), SEC-14, CI-03 og BUILD-02 i 1.20.2, samme dag. Se [del 6](#6-rettet-i-1202). Funnene under er beskrevet slik de var i 1.20.1. |
| Forrige gjennomgang | 1.19.0 (ytelse): `git show 3c4ffa9:CODE_REVIEW.md`. Status for de åpne funnene derfra og fra eldre gjennomganger står i [vedlegg A](#vedlegg-a-funn-fra-tidligere-gjennomganger-og-status). ID-ene er de samme. |

Linjenumrene gjelder commit `3c4ffa9`.

---

## 1. Sammendrag

**Ingen kritiske funn.** Ingen vei for en utenforstående til andre familiers data, ingen hemmelighet i koden eller Git-historikken, og ingen SQL-injeksjon.

Tre funn er høye:

- **Ingen CSP og ingen sikkerhetshoder (SEC-09, SEC-14).** Ett XSS-hull ville gitt full tilgang til kontoen, og appen kunne legges i en usynlig ramme.
- **Forsyningskjeden (CI-03, CI-02).** To actions var ikke festet til en commit, og `main` er ikke beskyttet. En kompromittert action eller et lekket token kunne publisert skadelig kode til alle.
- **Flyttingen til kryssav.no (OPS-08)** har flere feller, blant annet CAPTCHA, adressene for innlogging og domenekapring.

Flere punkter i bestillingen forutsatte en annen stack. Slik er den:

| Forutsetning | Slik er det |
| --- | --- |
| TypeScript | Ren JavaScript (ES-moduler) uten byggesteg og uten npm-pakker. Ingen typesjekk. |
| Cloudflare Pages med `_headers` | GitHub Pages. GitHub Pages kan ikke sette egne svarhoder. |
| Cloudflare | Workeren `kryssav-paminnelse`, Turnstile og DNS for kryssav.no. Ikke hosting. |
| Cookies | Sesjonen ligger i `localStorage` (PKCE). Ingen cookies. |
| Edge Functions, Storage | Ikke i bruk. Logikken ligger i SQL-funksjoner. |

### Det som er bra

- **RLS er på for alle 21 tabeller i produksjonen.** Skriving krever `parent_families()`, og lesing går gjennom `member_families()` og `visible_children()`. `guard_family()` stopper rader som peker på et barn i en annen familie. Fem tabeller har ingen regler med vilje og nås bare gjennom funksjoner: `code_attempts`, `join_codes`, `deleted_members`, `pay_reminders` og `settings`.
- `anon` har ingen rettigheter til tabeller eller funksjoner.
- Alle funksjoner med `security definer` har `search_path`.
- `approve_week` regner beløp og bonus på serveren og sjekker betaleren. `create_family` krever bekreftet e-post og har grenser per konto og totalt.
- **Ingen SQL-injeksjon.** `execute format(...)` brukes bare med `%I` og faste uttrykk, og verdier sendes med `using`. supabase-js sender alle verdier som parametere. `send_ntfy` poster til en fast adresse med emnet i JSON-kroppen.
- **Ingen hemmeligheter i repoet** eller i de 50 siste commitene. Den eneste `sb_secret_`-strengen er en oppdiktet testnøkkel. `js/config.js` har bare den publiserbare nøkkelen og Turnstile-nøkkelen for nettsiden, og begge er laget for å være offentlige.
- **XSS:** `escapeHtml` brukes på alle verdier i `js/render.js`, og `js/render.test.js` prøver en ondsinnet tekst på alle skjermene. Ingen `onclick=` eller lignende i HTML-en.
- **Sesjon:** PKCE-flyt. Utlogging tømmer det lokale (`forgetSignedIn`) og kaller `signOut`. Sanntidskanalen fjernes før en ny lages, og filtrerer på `family_id`.
- **CORS:** Supabase svarer med `*`. Det er ufarlig, fordi innloggingen sendes som et bearer-token i et hode, ikke som en cookie.
- **Cache:** service workeren lagrer bare filer fra appens egen adresse (`sw.js:36-39`). Svar fra Supabase lagres aldri.
- **Påminnelsen:** GitHub-tokenet i workeren har bare «Actions: Read and write». Alle 96 kjøringer siden 8. desember har gått bra.
- **I produksjonen:** ingen anonyme eller ubekreftede kontoer. `open_families` var av da gjennomgangen ble gjort, og ble slått på 13. desember 2026 (1.21.0).

---

## 2. Høy

### SEC-09 · Ingen CSP og ingen sikkerhetshoder

**Hvor:** `index.html:1-46`, `personvern.html`, hele nettstedet. Status: Bekreftet i kode.

GitHub Pages kan ikke sette egne svarhoder. Appen hadde derfor ingen av disse:

- `Content-Security-Policy`
- `Strict-Transport-Security`
- `X-Content-Type-Options`
- `Referrer-Policy`

Sesjonstokenet ligger i `localStorage`. Ett XSS-hull gir derfor full tilgang til kontoen. Uten CSP er `escapeHtml` det eneste forsvaret. Det er brukt riktig i dag, men ingenting stopper en feil i morgen.

**Forslag:**

1. **Nå:** CSP som meta-tag, før importkartet. Importkartet er det eneste skriptet i siden og slippes til med en hash. Det ene `style=""` i `js/render.js:1008` flyttes til en klasse, så `style-src 'self'` holder. En test regner ut hashen og feiler når importkartet endres.
2. **Når appen flytter til kryssav.no:** Cloudflare-proxy foran GitHub Pages og en Response Header Transform Rule med hodene under. Alternativet er Cloudflare Workers Static Assets med en `_headers`-fil, men det krever et Cloudflare-token i GitHub Actions. *Tillegg 1.24.2:* Flyttingen ble gjort uten proxy (OPS-08). Proxyen og hodene kommer i en egen versjon. Legg bare faste hoder i Cloudflare. Står CSP-en med hashen i en regel i Cloudflare, må regelen endres i hver versjon, ellers stopper nettleseren importkartet og appen starter ikke. La CSP-en bli i `index.html`, og legg bare `frame-ancestors 'none'` i hodet.

```text
Content-Security-Policy:   <samme som i index.html>; frame-ancestors 'none'
Strict-Transport-Security: max-age=300   (øk til 31536000 etter en uke uten feil)
X-Content-Type-Options:    nosniff
X-Frame-Options:           DENY
Referrer-Policy:           strict-origin-when-cross-origin
Permissions-Policy:        camera=(), microphone=(), geolocation=(), payment=()
```

### SEC-14 · Appen kan legges i en annen side (clickjacking)

**Hvor:** `index.html`, `js/app.js:2193`. Status: Bekreftet i kode.

Uten `frame-ancestors` eller `X-Frame-Options` kan en annen side legge appen i en usynlig ramme og lure en innlogget forelder til å trykke «Godkjenn» eller «Slett». `frame-ancestors` virker ikke i en meta-CSP.

**Forslag:** Appen starter ikke når den er i en ramme. Den viser bare en lenke som åpner den i en egen fane. Etter flyttingen kommer `frame-ancestors 'none'` og `X-Frame-Options: DENY` som svarhoder i tillegg (SEC-09 punkt 2).

### CI-03 · To actions var ikke festet, og Dependabot var ikke på

**Hvor:** `.github/workflows/pages.yml:45` og `:62`. Status: Bekreftet i kode.

- `actions/upload-pages-artifact@v3` og `actions/deploy-pages@v4` var festet til en tag som kan flyttes. Jobben har `pages: write` og `id-token: write`. Flyttes taggen til ondsinnet kode, publiseres den til appen, og alle sesjoner i `localStorage` kan stjeles.
- Repoet er offentlig, og ingen `dependabot.yml` fantes. Ingen ville fått vite om en sårbar action.
- Supabase-biblioteket ligger kopiert i `vendor/` og får ingen automatiske oppdateringer.

`checkout` og `setup-node` var allerede festet med SHA.

**Forslag:** Fest begge til commit-SHA med versjonen som kommentar, legg til `.github/dependabot.yml` for `github-actions`, og la en test kreve SHA i alle arbeidsflyter. Sjekk utgivelsene av supabase-js hver tredje måned.

### CI-02 · `main` er ikke beskyttet

**Hvor:** innstillingene for repoet. Status: Sjekket med GitHub-APIet.

Et lekket GitHub-token med skrivetilgang kan pushe rett til `main`, og Pages publiserer automatisk. Workerens token kan ikke det; det har bare tilgang til Actions.

**Forslag (i GitHub, ikke i koden):**

- Settings → Branches → regel for `main`: krev pull request, krev at sjekken `test` er grønn, og blokker force-push og sletting.
- Settings → Environments → `github-pages` → Deployment branches: bare `main`.
- Settings → Code security: slå på Dependabot alerts.

### OPS-08 · Flyttingen til kryssav.no har flere feller

**Hvor:** `js/config.js`, Supabase Auth, DNS-sonen i Cloudflare, `sw.js:33-52`. Status: Sjekket 13.12.2026, se tillegget under listen.

1. **Turnstile** godtar bare `nilsrle.github.io`. På kryssav.no feiler CAPTCHA, og barna kommer ikke inn med kode.
2. **Supabase Site URL og Redirect URLs** må få de nye adressene. Bruk eksakte adresser, ikke jokertegn som `https://*.github.io/**`. Fra 1.20.3 ber også lenken i e-posten om nøyaktig `https://kryssav.no/` (AUTH-02). Står den ikke under Redirect URLs, sender Supabase til Site URL.
3. **Domenekapring:** uten verifisert domene hos GitHub kan en annen konto i noen tilfeller ta domenet i bruk, for eksempel hvis Pages er av en periode.
4. **Netim-parkeringen:** A-postene for `kryssav.no` og `www` peker til Netim og er proxied. De må byttes ut, ikke suppleres.
5. **Innloggingene flytter ikke med.** `localStorage` hører til `nilsrle.github.io`. Alle må logge inn på nytt, og barna trenger ny kode. De gamle anonyme kontoene blir liggende (PRIV-02).
6. **Service workeren** på den gamle adressen viser kopien når nettet ikke svarer innen 3 sekunder. Test at den gamle adressen sender folk videre også når workeren allerede er installert.

**Forslag, i denne rekkefølgen:**

```text
1. GitHub (kontoen) → Settings → Pages → Verified domains → kryssav.no (TXT-post i Cloudflare)
2. Cloudflare DNS: slett A-postene til Netim. Legg inn, med «DNS only» til GitHub har laget sertifikatet:
     kryssav.no  A     185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153
     kryssav.no  AAAA  2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153
     www         CNAME nilsrle.github.io
3. Repoet: CNAME-fil med kryssav.no i det som publiseres. GitHub → Pages → Custom domain → Enforce HTTPS
4. Når sertifikatet finnes: slå på proxy, SSL/TLS «Full (strict)», Transform Rule fra SEC-09
5. Turnstile → Hostnames: legg til kryssav.no, behold nilsrle.github.io til alle har flyttet
6. Supabase → Auth → URL Configuration: Site URL https://kryssav.no/ og eksakte Redirect URLs
7. Google Cloud → OAuth consent screen: hjemmeside og personvernlenke på kryssav.no
8. DNSSEC i Cloudflare når sonen er aktiv, og DS-posten hos Netim
9. CAA: letsencrypt.org for GitHub. Cloudflare legger til sine egne når proxy er på
10. Test e-post, Google, barnekode, sanntid, varsel, og den gamle adressen med installert service worker
```

Dette bør være en egen versjon. Oppdater README, AGENTS.md, `personvern.html` og manifestet i samme endring.

**Tillegg 1.24.2 (13.12.2026), sjekket med lesing i Cloudflare og i GitHubs dokumentasjon:**

- Punkt 1 (Turnstile) er gjort. Widgeten godtar `kryssav.no`, `www.kryssav.no` og `nilsrle.github.io`.
- TXT-posten for å verifisere domenet hos GitHub finnes i Cloudflare. Det som gjenstår, er å trykke Verify i GitHub.
- Steg 3 i listen er feil. Med publisering fra GitHub Actions lager GitHub ingen `CNAME`-fil, og en som finnes, brukes ikke. Domenet står bare under Settings → Pages → Custom domain.
- Steg 4 er utsatt. Flyttingen gjøres med «DNS only». Bak proxyen kan GitHubs sjekk av DNS og fornyelsen av sertifikatet feile, og Cloudflare kan holde på en gammel `sw.js`. Proxyen og svarhodene kommer i en egen versjon, med bare faste hoder (SEC-09).
- Steg 8 er gjort. DNSSEC er aktiv i Cloudflare.
- Steg 9 (CAA) er valgfritt og ikke gjort.
- Postene for e-post (MX, SPF, DMARC) skal stå som de er.
- `personvern.html` og manifestet trenger ingen endring. Manifestet bruker `./`, og personvernerklæringen nevner GitHub Pages og Cloudflare Turnstile, som fortsatt stemmer.
- Rekkefølgen, slik den står i README under «Ny adresse»: verifiser domenet, Supabase, DNS, domenet i repoet og Enforce HTTPS, Google, test, telefonene.
- Punkt 6 (service workeren): navigeringen går til nettet først. Et svar som sender videre, lagres ikke i kopien og gis videre til nettleseren. Svarer ikke nettet innen 3 sekunder, vises kopien på den gamle adressen én gang til. Testet lokalt i Chromium med to adresser.

---

## 3. Medium

### SEC-15 · Ett globalt tak på kodeforsøk kan stenge barnas innlogging

**Hvor:** `supabase/schema.sql:2694` (`redeem_code`). Status: Bekreftet i kode.

`redeem_code` stopper alle når det har vært 300 feil forsøk til sammen på ti minutter. Hver konto kan ha 10 feil forsøk i timen. 30 anonyme kontoer, som koster én Turnstile-løsning hver, kan derfor stenge kodeinnloggingen for alle familier, og angrepet kan gjentas.

Taket beskytter nesten ikke. Kodene har 50 bit tilfeldighet og varer i 15 minutter. 10 000 gjetninger gir rundt 1 av 10¹¹ i sjanse for å treffe en bestemt kode. Det er grensen per konto som beskytter.

Fra 1.22.0 deler paringstallet (`offer_pairing`) det samme taket og den samme tabellen. Feil koder fra anonyme kontoer kan derfor også stoppe foreldre som skriver inn et tall. Tallet har bare seks sifre, men bare en forelder i en familie kan gjette, og en telefon blir ikke med før noen trykker «Ja» på den. Taket kan derfor heves også for tallene.

**Forslag:** Hev taket så det bare stopper et massivt angrep, og senk grensen for anonyme innlogginger per IP i Supabase (Auth → Rate Limits).

```sql
if (select count(*) from public.code_attempts where at > now() - interval '10 minutes') >= 5000 then
```

### PERF-13 · Katalogen lastes med alle bildene

**Hvor:** `js/storage.js:467`, `:592` (`select("*")` på `chores`), `supabase/schema.sql:1085` (opptil 400 000 tegn per bilde). Status: Bekreftet i kode.

PERF-07 fjernet kopiene i ukene, men katalogen lastes fortsatt med bildene ved hver innlasting og ved hver sanntidsendring i katalogen. 20 oppgaver med bilde gir rundt 8 MB. Ingen har lagt inn bilder ennå.

**Forslag:** En generert kolonne `has_image`, en kolonneliste uten `instruction_image` for `chores`, og bildet hentes når oppgaven åpnes. Lagringen må ikke tolke et bilde som ikke er lastet som et bilde som er fjernet (`js/map.js:95`). Det varige alternativet er en privat bøtte i Supabase Storage med RLS per familie.

```sql
alter table public.chores
  add column if not exists has_image boolean generated always as (instruction_image is not null) stored;
```

### SEC-16 · ntfy-emner kan være korte og lette å gjette

**Hvor:** `supabase/schema.sql:134` (`adults.ntfy_topic`, ingen sjekk), `:212` og `:1100` (`children.ntfy_topic`, bare høyst 200 tegn), `js/app.js:864`. Status: Bekreftet i kode.

Alle som kjenner et emne på ntfy.sh, kan lese varslene: barnets navn, oppgaver og beløp. Knappen i appen lager gode emner (72 bit, `js/app.js:1045`), men en forelder kan skrive inn `emma`.

**Forslag:** Krev format og minstelengde i databasen og i skjemaet. Ingen emner er satt i produksjonen, så sjekken treffer ingen data.

```sql
alter table public.children add constraint children_ntfy_topic_format
  check (ntfy_topic = '' or ntfy_topic ~ '^[A-Za-z0-9_-]{16,64}$');
alter table public.adults add constraint adults_ntfy_topic_format
  check (ntfy_topic = '' or ntfy_topic ~ '^[A-Za-z0-9_-]{16,64}$');
```

### PRIV-02 · Anonyme og forlatte kontoer slettes aldri

Fra før, fortsatt åpen. Hver barnekode gir en anonym konto som blir liggende når barnet logger ut, bytter telefon eller fjernes. Etter flyttingen (OPS-08 punkt 5) blir alle de gamle liggende.

**Forslag:** En funksjon bare service-rollen kan kjøre, kalt én gang i døgnet av påminnelsen. Test mot den lokale databasen først, fordi sletting i `auth.users` ikke kan angres.

```sql
create or replace function public.purge_orphan_accounts()
returns integer language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  delete from auth.users u
   where u.is_anonymous
     and u.created_at < now() - interval '30 days'
     and not exists (select 1 from public.members m where m.user_id = u.id);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.purge_orphan_accounts() from public, anon, authenticated;
grant execute on function public.purge_orphan_accounts() to service_role;
```

### OPS-04 · E-postkoden kommer bare frem til Supabase-teamet

Fra før. Til SMTP er lagt inn, sender Supabase bare e-post til medlemmer av teamet. SMTP fra hei@kryssav.no er beskrevet i README.

Hent DKIM-posten fra Netim. Stram inn DMARC fra `p=none` når rapportene er i orden. Sett grensen for e-post i Supabase etterpå.

### ARC-04 og CI-02 · Ingen typesjekk eller lint, og `app.js` har ingen tester

Fra før. `js/app.js` har 2193 linjer og styrer innlogging, lagring og sanntid uten tester.

**Forslag:** Typesjekk JavaScript med JSDoc og `checkJs`, uten byggesteg. Det krever TypeScript i CI, som er en ny avhengighet.

```json
{ "compilerOptions": { "checkJs": true, "noEmit": true, "target": "es2022", "module": "es2022",
    "moduleResolution": "bundler", "lib": ["es2022", "dom"] }, "include": ["js/**/*.js", "sw.js"] }
```

### DATA-04 · Vanlig lagring går i mange steg uten transaksjon

Fra før. `saveCloud` (`js/storage.js:624`) lagrer tabell for tabell. Feiler ett steg, er databasen halvveis lagret. Lagrer to foreldre samtidig, vinner den siste uten at noen får beskjed.

**Forslag:** Flytt lagringer som hører sammen inn i én RPC, slik `approve_week` gjør. Sjekk `updated_at` ved oppdatering, så den som har en gammel versjon, får beskjed.

---

## 4. Lav

| ID | Hvor | Hva | Forslag |
| --- | --- | --- | --- |
| SEC-17 | `supabase/schema.sql:1085`, `:1091` | `instruction_image` sjekkes bare på lengde. En `https://`-adresse godtas, og barnets telefon henter den da fra en fremmed server. Ingen XSS: `src` er escapet. | `check (instruction_image is null or instruction_image ~ '^data:image/(png\|jpeg\|webp);base64,')`. CSP-en (`img-src 'self' data: blob:`) stopper det allerede i nettleseren fra 1.20.2. |
| RT-03 | Sanntid | DELETE-hendelser kan ikke filtreres på `family_id`. Alle som lytter på tabellen, får primærnøkkelen til slettede rader i andre familier. Nøklene har et tidsstempel, men ikke navn eller beløp. | Godta det, eller la klienten se bort fra nøkler den ikke kjenner. Vurderes sammen med RT-02. |
| CODE-06 | `supabase/schema.sql:28`, `:33-34`, `:131`, `:198-199`, `:919`, `:1012-1049`, `:2306` | Rester fra før flere familier: tabellen `settings`, `families.ntfy_nils` og `ntfy_mor` (barn kan lese `families`), `member_role()` og `my_child_id()`, `payer_mode 'nils'` som standard, `'nils'` som reserve i `payer_for`, og familien `f-1` som lages ved første kjøring. | En egen versjon som fjerner dem, med sikkerhetskopi først og test mot den lokale databasen. |
| CODE-07 | `js/storage.js:402`, `:524`, `js/logic.js:1796` | `schemaVersion`, `loadCloud` og `markReminded` brukes bare av testene. | Slett dem og testene, eller merk dem som testhjelpere. |
| CODE-08 | `js/logic.js:23-29`, `js/map.js:366` | Nils og Mamma er standard voksne, og «Mamma og Nils» er standard familienavn. En familie uten voksne-tabellen får disse navnene. | Tom liste og «Legg til voksne». |
| CI-04 | `.github/workflows/test.yml:29`, `pages.yml:33` | `checkout` mangler `persist-credentials: false`. Tokenet (bare `contents: read`) ligger i `.git/config` hele jobben. | Som i `reminder.yml`. |
| BUILD-02 | `index.html`, `personvern.html`, `sw.js` | Versjonen i `?v=` står for hånd mange steder. Med CSP-hashen kommer en avhengighet til. | Rettet i 1.20.2: `scripts/csp.test.mjs` sjekker hashen, og `scripts/sw.test.mjs` sjekker at tallet er likt. |
| SEC-18 | Supabase Auth | «Leaked password protection» er av. Det gjelder bare innlogging med passord, som appen ikke bruker. | Slå av passord i Supabase hvis det er på. Ellers slå på beskyttelsen (krever Pro). |
| SEC-19 | `supabase/schema.sql:2381` | `approve_week` lagrer `detail` fra klienten etter en typesjekk. Lengden er begrenset (20 000 tegn), bare en forelder kan sende den, og innholdet escapes ved visning. | Bygg `detail` på serveren fra oppgavene som godkjennes, slik summen bygges. |

---

## 5. Handlingsplan

1. **Beskytt `main` (CI-02)** i innstillingene for repoet, og slå på Dependabot alerts. Festede actions og `dependabot.yml` kom i 1.20.2.
2. **Gjør ferdig SMTP med hei@kryssav.no (OPS-04).** DKIM, test av e-postkoden og grensene i Supabase.
3. **En liten databaseversjon med SEC-15, SEC-16 og SEC-17.** Hev det globale taket, krev format på ntfy-emner og bilder.
4. **Flytt til kryssav.no etter sjekklisten i OPS-08**, som egen versjon. Fra 1.24.2 står stegene i README under «Ny adresse», med «DNS only». Svarhodene fra SEC-09 punkt 2 og `frame-ancestors` kommer senere med proxy og Transform Rule.
5. **PRIV-02 rett etter flyttingen**, så de gamle anonyme kontoene ryddes. **PERF-13** før noen legger inn bilder.

---

## 6. Rettet i 1.20.2

`npm test` går gjennom, også de nye testene. Databasen er ikke endret.

| ID | Status | Hva er gjort |
| --- | --- | --- |
| SEC-09 | Delvis rettet | `index.html` har en CSP som meta-tag foran importkartet. Den slipper til appens egne filer, Supabase-prosjektet (`https` og `wss`), ntfy.sh og Turnstile, og ingenting annet. Ingen `'unsafe-inline'` eller `'unsafe-eval'`. Importkartet slippes til med hash. Feltet for kroner har klassen `amount-input` i stedet for `style=""`. `personvern.html` har en CSP uten skript. Svarhodene (HSTS, `nosniff`, `frame-ancestors`) gjenstår til appen flytter til kryssav.no (OPS-08). |
| SEC-14 | Rettet | I en ramme starter ikke appen. `renderFramed` i `js/render.js` viser bare en lenke som åpner appen i en egen fane, uten `?`-delen av adressen. |
| CI-03 | Rettet | `upload-pages-artifact` og `deploy-pages` er festet til commit-SHA (v3.0.1 og v4.0.5), slik GitHub løste taggene ved siste publisering. `.github/dependabot.yml` foreslår nye versjoner av actions hver mandag, samlet i én PR. Testen krever SHA og versjonskommentar i alle arbeidsflyter. `upload-pages-artifact` bruker selv `actions/upload-artifact@v4` med tag. Det kan ikke endres herfra. |
| BUILD-02 | Rettet | `scripts/csp.test.mjs` regner ut hashen og sier hva den skal være når importkartet endres. |

Sjekket i Chromium med en lokal server:

- Innloggingssiden i skymodus, med Supabase og Turnstile byttet ut med falske svar, og innlogging med kode til og med kallet til Supabase.
- Alle fanene for forelderen i prøvemodus.
- `personvern.html`.
- Ingen av disse ga brudd på CSP-en.
- En `fetch` til en fremmed adresse, et fremmed bilde, et skript i siden og `style=""` ble stoppet.
- I en ramme fra en annen adresse ble bare lenken vist.

**Ikke sjekket:** den ekte Turnstile-widgeten, fordi `challenges.cloudflare.com` ikke kan nås herfra. Cloudflare krever `https://challenges.cloudflare.com` i `script-src` og `frame-src`, og CSP-en har det. Prøv innlogging med kode på en telefon etter publisering.

## 7. Rettet i 1.20.3

Funnet kom etter gjennomgangen. En forelder fikk 404 da lenken i e-posten ble åpnet.

| ID | Status | Hva er gjort |
| --- | --- | --- |
| AUTH-02 | Rettet | **Lenken i e-posten førte til en side som ikke finnes.** `signInWithOtp` (`js/app.js`) sendte ikke `emailRedirectTo`. Supabase brukte da `Referer`, som mot en annen side bare er domenet (`https://nilsrle.github.io/`), og godtok den fordi vertsnavnet er det samme som i Site URL. Innloggingsloggen i Supabase viste at koden ble godtatt, og at lenken så sendte til roten av domenet. Nå sendes `emailRedirectTo: redirectUrl()`, som Google-innloggingen alltid har gjort. Lenken virker fortsatt bare i nettleseren som ba om koden (PKCE). |
| AUTH-03 | Rettet i Supabase (1.20.4) | **E-posten hadde ingen kode.** Innloggingssiden ber om koden fra e-posten, men Supabase brukte standardmalene på engelsk med bare en lenke. «Magic Link» og «Confirm signup» viser nå koden på norsk, stort og i emnet, og lenken smått nederst. Teksten står i README under «E-postmalene». |

Sjekket i Chromium med appen under `/kryssav/` og Supabase byttet ut med falske svar: `POST /auth/v1/otp` har `redirect_to=…/kryssav/`, CAPTCHA-token og `code_challenge`, og CSP-en gir ingen brudd.

---

## Vedlegg A: Funn fra tidligere gjennomganger og status

| ID | Tittel | Status |
| --- | --- | --- |
| OPS-04 | E-postkoden kommer bare frem til Supabase-teamet | Delvis rettet. README beskriver SMTP fra hei@kryssav.no. Rettet når SMTP er lagt inn i Supabase. |
| SEC-09 | Tredjepartskode uten integritet, ingen CSP | Delvis rettet i 1.20.0 (biblioteket og skriften i repoet) og 1.20.2 (CSP). Svarhodene gjenstår (OPS-08). Turnstile lastes fra Cloudflare når CAPTCHA er på. |
| CI-02 | `main` er ikke beskyttet, ingen lint eller typesjekk | Åpen. Beskyttelsen er sjekket: den er ikke på. |
| DATA-03 | Ingen automatisk sikkerhetskopi | Delvis rettet i 1.12.0. Automatisk kopi gjenstår. |
| DATA-04 | Lagringen går i mange steg uten transaksjon | Delvis rettet. Godkjenning og tilbakesending er transaksjoner. |
| OPS-05 | Databasen og appen publiseres hver for seg | Åpen |
| PRIV-02 | Kontoene i Supabase Auth slettes aldri | Åpen. Forslag i del 3. |
| ARC-01 | Reglene finnes både i JavaScript og SQL | Åpen |
| ARC-04 | `app.js` er for stor og uten tester | Åpen |
| PERF-08 | Hver hendelse fra sanntid lastet hele familien | Punkt 1 og 2 rettet i 1.20.0. Punkt 3 er ikke gjort, med begrunnelse i `git show 3c4ffa9:CODE_REVIEW.md`, del 7. |
| PERF-09 | Hver side telles på nytt | Ikke endret, med vilje (samme sted). |
| RT-02 | Sanntid med `postgres_changes` | Ikke gjort. Vurderes når det er flere familier. |
| DB-04 | `maintain_periods` tar lengre tid i produksjonen | Venter på ny måling. |
| PERF-07, DB-01, DB-02, DB-03, DB-05, PERF-06, PERF-10, PERF-11, PERF-12, RT-01 | Fra 1.19.0 | Rettet i 1.20.0. PERF-07 gjaldt ukene. Katalogen er PERF-13. |
| LOGIC-04, LOGIC-05, CODE-05, UX-02 | Se `git show 79465de:CODE_REVIEW.md`, del 4 | Åpne. Ikke vurdert på nytt. |
| Eldre funn | Fra 1.11.0, 1.17.1 og 1.18.1 | Rettet i 1.14.0–1.19.0. Se `git show 3c4ffa9:CODE_REVIEW.md`, vedlegg A. |

## Vedlegg B: Begrensninger

- Innstillingene i Supabase Auth (rate limits, leverandører, adresser), Turnstile og GitHub er bare delvis sett. Om passordinnlogging er på, er ikke sjekket.
- Ingen aktive sikkerhetstester mot produksjonen. Det som står om misbruk (SEC-15, SEC-16), er regnet ut fra koden.
- DNS for kryssav.no ligger i Cloudflare, og sonen er aktiv (sjekket 13.12.2026). Postene er sett i Cloudflare, ikke slått opp på nettet.
- Linjenumrene i del 2–4 gjelder commit `3c4ffa9`.
