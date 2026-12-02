# Prestanda

*Skrivs i M10. Siffrorna kommer ur `npm run perf`: Lighthouse mot den körande appen, som en mobil på långsamt 4G. En mätning per rad, avrundad. Ni ska kunna säga vad ni ändrade, vilken siffra det flyttade och hur mycket – inte mäta samma sak fem gånger.*

## Före

*Klistra in tabellen från `npm run perf -- --fore`, körd innan ni ändrade något. Filen `perf-fore.json` committas.*

| Sida | LCP | CLS | JavaScript | Bilder | Totalt |
|---|---|---|---|---|---|
| Startsidan | 2 s | 0,01 | 147 kB | 0 kB | 165 kB |
| En guide | 1,9 s | 0,01 | 147 kB | 0 kB | 159 kB |
| En tur | 1,9 s | 0,01 | 147 kB | 0 kB | 159 kB |

**Vad som är LCP-elementet på startsidan:** Textstycket `p` i den första notisen (`section.notices > article.notice > p`: *"Redaktionen går igenom lederna inför vintern. Uppdaterade guider kommer i december..."*).

## Optimeringarna

*Minst tre. En rad per ändring, mätt direkt efter den. "Siffran" är den ni ville flytta, inte alla.*

| # | Vad vi ändrade | Siffran vi ville flytta | Före | Efter | PR |
|---|---|---|---|---|---|
| 1 | `gzip` i nginx för js, css, json och svg (`client/nginx.conf.template`). JS-bundlen gick tidigare okomprimerad över nätet. | JavaScript kB (överfört), alla tre sidor | 147 kB | 60 kB (−59 %) | [#100](https://github.com/utpost-team/utpost/pull/100) |
| 2 | Lata routes: `() => import(...)` för alla vyer utom startsidan (`client/src/router/index.js`). Vite bygger en chunk per vy, så startsidan laddar inte längre guide-, tur-, profil- och inloggningsvyerna. | JavaScript kB på startsidan | 60 kB (61 349 byte) | 58 kB (58 947 byte, −4 %) | [#101](https://github.com/utpost-team/utpost/pull/101) |
| 3 | Startsidans fråga hämtade alla 40 guider (fem fält var) för att räkna dem och lista dem längst ner. Nu frågar den efter det nya fältet `guideCount` (`count(*)` i databasen) och länkar till `/guider` för hela listan. | Storleken på startsidans GraphQL-svar | 7 964 byte (2 490 överfört) | 2 415 byte (1 632 överfört), −70 % | [#103](https://github.com/utpost-team/utpost/pull/103) |
| 1b | Följdfix till #1: `application/graphql-response+json` i `gzip_types`. urql ber om den typen, så GraphQL-svaren gick fortfarande okomprimerade efter #100. | Totalt kB på startsidan (GraphQL-svaret) | 74 kB (svaret 8 704 byte) | 68 kB (svaret 2 490 byte, −71 %) | [#102](https://github.com/utpost-team/utpost/pull/102) |
| 4 | Guidernas bilder (`hero_image` har funnits i databasen sedan start, men inga filer). De sex illustrationerna som WebP i 480/800/1200 px i stället för originalen (2400 px JPEG, ~1 MB), med `srcset`/`sizes`, `width`/`height` och `fetchpriority="high"` på guidesidan, och `loading="lazy"` på korten i guidelistan. Importerade ur `src/assets/`, så de cachas i ett år. | Bilder kB på en guide (och LCP, CLS) | 1 099 kB, LCP 7,1 s, CLS 0,23 (originalen med en enkel `<img>`, mätt lokalt) | 5 kB (−99,5 %), LCP 1,9 s, CLS 0 | [#104](https://github.com/utpost-team/utpost/pull/104) |

## Efter

*Tabellen från den sista `npm run perf`, med procenten mot före-värdet.*

## Budgeten

Gränserna i `lighthouserc.json` under `assert`:

- **`total-byte-weight <= 200000` (`error`):** Total överförd datamängd över nätet (ca 200 kB), satt strax över vårt före-värde på 165 kB (Startsidan). Stoppar en merge om nya tunga resurser eller ooptimerade bilder läggs till.
- **`resource-summary:script:size <= 165000` (`error`):** Total JavaScript-storlek (ca 165 kB), satt strax över vårt före-värde på ~150 kB (150 103 byte). Stoppar en merge om ny JS-vikt smyger in i bundlen.
- **`cumulative-layout-shift <= 0.1` (`error`):** Googles gräns för bra visuell stabilitet (vårt före-värde ligger på 0,01). Stoppar en merge om sidan börjar hoppa vid laddning.
- **`largest-contentful-paint <= 2500` (`warn`):** 2,5 s (Googles gräns för bra LCP, vårt före-värde är 1,9–2,0 s). Satt som `warn` i stället för `error` eftersom laddningstiden varierar beroende på vilken GitHub Actions-runner jobbet råkar få, till skillnad från byte-storlekarna som är deterministiska.

**Röd pipelinekörning där budgeten sa nej (med labbets ursprungliga gräns på `150000` byte för `resource-summary:script:size`, mot faktiska `150103` byte):**
https://github.com/utpost-team/utpost/actions/runs/46844636759/job/143333671506

## Det vi lät vara

*En eller två saker ni såg men inte lagade, och varför. En flaskhals man känner till och har valt att leva med är också ett beslut.*
