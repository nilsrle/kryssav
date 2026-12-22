# Oppstart i mobilvisning

Med 260 ukers historikk tok det 516 ms fra navigasjonen startet til sjekklisten hadde fått tid til å vises. Det var 42 ms mer enn med fire uker. Dette er en lokal måling i Chrome med simulert mobilvisning. Den sier ingenting om ventetiden for innlogging eller henting fra Supabase på en fysisk telefon.

## Resultater 22. desember 2026

Tallene er medianer av sju målinger per størrelse i Chrome 159.0.8154.58 på Windows. Første runde var oppvarming. Begge kjøringer brukte samme maskin og innstillinger.

| Uker | Oppgaver | Lokal JSON | Før oppdeling | Etter oppdeling | Min–maks etter |
|---:|---:|---:|---:|---:|---:|
| 4 | 35 | 25 KiB | 458 ms | 474 ms | 458–523 ms |
| 52 | 371 | 242 KiB | 481 ms | 481 ms | 456–566 ms |
| 156 | 1 099 | 711 KiB | 498 ms | 499 ms | 480–583 ms |
| 260 | 1 827 | 1 180 KiB | 514 ms | 516 ms | 504–570 ms |

Forskjellene på 0–16 ms mellom [utgangspunktet](https://github.com/nilsrle/kryssav/commit/21a1d4a) og den oppdelte koden ligger innenfor variasjonen i målingene. Forsøket gir ikke grunnlag for å si at oppdelingen alene endret oppstartstiden.

## Gjenta målingen

1. Installer Chrome og kjør `npm ci --ignore-scripts` i repoet.
2. Lukk tunge programmer og kjør `npm run benchmark:mobile`. Bruk samme maskin og nettleserversjon ved sammenligning.
3. Noter minimum, median og maksimum. Gjenta forsøket ved store variasjoner.

[Oppstartstesten](../scripts/benchmark-mobile.mjs) bygger siden og bruker en lokal testserver med prøvemodus. Hver navigasjon får en ny nettleserkontekst på 390 × 844 med berøring og fire ganger langsommere CPU i Chrome. Testdata legges i lokal lagring før navigasjonen. Målingen slutter ved andre animasjonsramme etter at første sjekkliste er i dokumentet. Den måler ikke når alle bilder og skrifter er ferdig lastet.

`npm run benchmark` bruker den samme syntetiske familien i Node og måler blant annet kopiering, lagringsplan og generering av HTML. [Eldre målinger](https://github.com/nilsrle/kryssav/blob/f5bceb8cb76f4fa07e864c826beefbee64c08dba/docs/teknisk-plan.md) beskriver enkeltdeler av arbeidet og kan ikke sammenlignes direkte med oppstart i Chrome.
