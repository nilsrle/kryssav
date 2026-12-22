# Tilbakemeldinger fra Mer og Meg

## Bekreftet levering 22. desember 2026

Netim godtok [testmeldingen fra GitHub Actions](https://github.com/nilsrle/kryssav/actions/runs/51055100623) på første forsøk i denne kjøringen. Vi fant meldingen fra **hei@kryssav.no** til **kontakt@kryssav.no** i innboksen etter videresending.

Testen bekreftet sending og videresending. Den brukte ingen meldinger fra Supabase. Den ordinære køen må kontrolleres separat ved behov.

## Netim SMTP fra 1.65.1

- `scripts/feedback.mjs` bruker curl med sertifikatkontroll og kryptert SMTP direkte til [mail1.netim.hosting på port 465](https://support.netim.com/en/docs/general-public/email/set-up-my-email-client). Avsender og brukernavn er hei@kryssav.no. Mottaker er kontakt@kryssav.no som videresendes hos Netim.
- Lagre postkassepassordet i GitHub Settings → Secrets and variables → Actions → `NETIM_SMTP_PASSWORD`. Oppdater også Supabase Authentication → SMTP Settings ved passordbytte. Begge tjenestene bruker samme konto. Ikke endre DNS for denne overgangen. Tidligere sendenøkkel brukes ikke lenger.
- Velg Actions → Test Netim SMTP → Run workflow på main. Testen kan også startes med `[test-netim]` i en commit på main som endrer `scripts/feedback.mjs`. Den sender én fast melding med emnet «Test av e-postvarsler fra KryssAv». Testen har ingen Supabase-nøkkel og berører ingen meldinger i køen.
- Ved tidsavbrudd venter curl inntil 25 sekunder på forbindelse. Bare når curl bekrefter at TCP aldri ble etablert og ingen byte ble sendt, får SMTP-testen ett nytt forsøk i en egen jobb. Sjekk den siste jobben som faktisk kjørte. Ved avvist passord eller usikker leveringsstatus stanser testen. Ordinære varsler beholder den vanlige køen.
- Kontroller at Netim godtok sendingen i Actions, og sjekk deretter innboksen og søppelpost hos mottakeren av videresendingen. Et grønt SMTP-steg bekrefter bare at Netim tok imot meldingen. Hvis videresendingen feiler, kontroller adressen i Netim og eventuelle returer til hei@kryssav.no.
- Skjema 1.65.0 ble [installert](../supabase/migrations/20261222094451_kryssav_1_65_feedback.sql) 22. desember. Ingen ny migrering. Bruk kun oppdiktede data ved testing.
- Hold skjemaet utenfor Data API og sanntid. Kontroller rettighetene med Supabase Security Advisor.
- Etter utrulling kan du sende en syntetisk tilbakemelding fra en prøvefamilie. Kontroller at Påminnelse setter `notified_at` og at neste kjøring ikke sender samme gruppe på nytt.

## Les og følg opp

Åpne Supabase Table Editor → kryssav_private → feedback. Sorter etter `created_at`, nyeste først. Se `topic`, `message` og eventuelt `reply_email`. Behandle meldinger som ubetrodd tekst. Svar bare på forespørsel. Det finnes ingen lesetilgang i appen. Ikke kopier meldinger til offentlige saker eller logger.

- `feedbackCard` og `submitFeedback` gir innloggede medlemmer ett skjema med fire kategorier. Prøvemodus og foreldres forhåndsvisning sender ingenting. Samme skjema bruker samme UUID ved ny innsending av uendret utkast. Appversjonen er bygge-ID fra `?v=` i app.js, også synlig i hurtigbuffernavnet i docs/status.md. Nettleser og plattform er grove anslag.
- `submit_feedback` sjekker rollen i valgt familie og utleder Mer eller Meg fra rollen. Adressen hentes fra bekreftet konto ved aktivt svarvalg. Meldingene inneholder ingen automatisk familie-, bruker- eller barne-ID. Konto-ID i `feedback_limits` brukes separat til fem forsøk per time. Unngå private opplysninger i fritekst.
- `feedback_pending` sletter utløpte tellere og meldinger eldre enn 90 dager ved neste kjøring. Den returnerer opptil 100 UUID-er til driftstjenesten. Jobben kjører normalt omtrent to ganger i timen og sender ett felles varsel per ikke-tomme gruppe. E-posten inneholder ingen ID-er, svaradresser eller fritekst. `feedback_ack` markerer gruppen først når Netim har godtatt sendingen. Det bekrefter ikke levering til innboksen.
- Mangler `NETIM_SMTP_PASSWORD`, viser jobben en advarsel uten å stoppe påminnelser eller opprydding. Meldinger i køen varsles når passordet er lagt inn, innenfor lagringstiden på 90 dager. Grønn jobb alene bekrefter derfor ikke e-postlevering.
- Ved feil kontroller SMTP-tilgang og kvoter hos Netim. Curl-kode 67 betyr avvist innlogging, 28 betyr tidsavbrudd. Samme gruppe gir samme Message-ID. Hvis SMTP lykkes men kvitteringen til Supabase feiler, kan neste forsøk gi et ekstra varsel. Ved langvarig driftsstans må opprydding følges opp.
- Når appen rulles tilbake, behold køen og sørg for videre opprydding. Ikke slett innsendte meldinger ved kodeendring.

## Tester

`js/render.test.js` tester roller, kategorier, svarvalg, kontaktlenke og forhåndsvisning. `scripts/feedback.test.mjs` bruker simulerte HTTP- og SMTP-svar. `supabase/test/27-feedback.sql` testes både direkte og etter oppgradering i `05-feedback.sql`. Kontroller tom tekst, avbrutt nett og dobbel innsending på en testenhet før bred innføring.
