# Tilbakemelding fra Mer og Meg

Prosjektplanen registrerte oppgradering av produksjonsdatabasen til 1.65.0 den 22. desember 2026. E-postlevering må kontrolleres separat. Ikke send inn ekte personopplysninger i test.

## Oppsett og kontroll

1. Mottaker er kontakt@kryssav.no. Kontroller at adressen tar imot post. Kontakt oss ved innlogging åpner e-postappen.
2. Verifiser underdomenet varsler.kryssav.no hos [Resend](https://resend.com/docs/dashboard/domains/introduction) med leverandørens DNS-verdier i Cloudflare. Behold Netims MX og Supabase SMTP uendret. Bruk avsender varsler@varsler.kryssav.no.
3. Lag en nøkkel med kun senderettighet for underdomenet og lagre som `FEEDBACK_RESEND_KEY` i GitHub Settings → Secrets and variables → Actions. Del aldri passord eller nøkler i chat eller kode.
4. Sjekk `public.schema_version`. Ved 1.65.0 er tabellene allerede på plass. Bare ved oppgradering fra 1.62.0 kjører du [migreringen](../supabase/migrations/20261222094451_kryssav_1_65_feedback.sql) én gang i Supabase før publisering. Den oppretter tabeller i `kryssav_private` og tre RPC-er. Hold skjemaet utenfor Data API og sanntid. Kjør Supabase Security Advisor og kontroller rettighetene.
5. Etter utrulling, send en syntetisk melding fra en egen prøvefamilie og kjør «Påminnelse» fra main eller vent på neste ordinære jobb. Kontroller at varselet kommer til riktig innboks og at `notified_at` er satt. Kjør igjen og kontroller at det ikke kommer et ekstra varsel. Det trengs reell tilgang til innboksen for å bekrefte levering.

## Les og følg opp

Åpne Supabase Table Editor → kryssav_private → feedback. Sorter etter `created_at`, nyeste først. Se `topic`, `message` og eventuelt `reply_email`. Behandle meldinger som ubetrodd tekst. Svar bare på forespørsel. Det finnes ingen lesetilgang i appen. Ikke kopier meldinger til offentlige saker eller logger.

- `feedbackCard` og `submitFeedback` gir innloggede medlemmer ett skjema med fire kategorier. Prøvemodus og foreldres forhåndsvisning sender ingenting. Samme skjema bruker samme UUID ved ny innsending av uendret utkast. Appversjonen er bygge-ID fra `?v=` i app.js, også synlig i hurtigbuffernavnet i docs/status.md. Nettleser og plattform er grove anslag.
- `submit_feedback` sjekker rollen i valgt familie og utleder Mer eller Meg fra rollen. Adressen hentes fra bekreftet konto ved aktivt svarvalg. Meldingene inneholder ingen automatisk familie-, bruker- eller barne-ID. Konto-ID i `feedback_limits` brukes separat til fem forsøk per time. Unngå private opplysninger i fritekst.
- `feedback_pending` sletter utløpte tellere og meldinger eldre enn 90 dager ved neste kjøring. Den returnerer opptil 100 UUID-er til driftstjenesten. Jobben kjører normalt via Cloudflare 8 og 38 minutter over hver time, med GitHub som reserve 17 og 47 minutter over og sender ett felles varsel per ikke-tomme gruppe. E-posten inneholder ingen ID-er, svaradresser eller fritekst. `feedback_ack` markerer gruppen først når Resend har godtatt sendingen. Det bekrefter ikke levering til innboksen.
- Mangler `FEEDBACK_RESEND_KEY`, viser jobben en advarsel uten å stoppe påminnelser eller opprydding. Meldinger i køen varsles når nøkkelen er lagt inn, innenfor lagringstiden på 90 dager. Grønn jobb alene bekrefter derfor ikke e-postlevering.
- Ved feil kontroller Actions, Resend og DNS. Kjør på nytt etter retting. Samme gruppe får samme [idempotensnøkkel](https://resend.com/docs/dashboard/emails/idempotency-keys). Ved ny gruppesammensetning eller langvarig feil etter sending kan et ekstra varsel forekomme. Ved stans i jobben må opprydding også følges opp.
- Når appen rulles tilbake, behold køen og sørg for videre opprydding. Ikke slett innsendte meldinger ved kodeendring.

## Tester

`js/render.test.js` tester roller, kategorier, svarvalg, kontaktlenke og forhåndsvisning. `scripts/feedback.test.mjs` bruker simulerte HTTP-svar. `supabase/test/27-feedback.sql` testes både direkte og etter oppgradering i `05-feedback.sql`. Kontroller tom tekst, avbrutt nett og dobbel innsending på en testenhet før bred innføring.
