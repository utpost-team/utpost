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

Mätt 2026-12-02 på `main` efter #104, `npm run perf -- --runs 3` (medianen). Pipelinens Prestanda-jobb på samma commit gav samma vikter.

| Sida | LCP | CLS | JavaScript | Bilder | Totalt |
|---|---|---|---|---|---|
| Startsidan | 1,6 s (−20 %) | 0,01 | 58 kB (−61 %) | 0 kB | 67 kB (−59 %) |
| En guide | 1,8 s (−5 %) | 0 | 61 kB (−59 %) | 5 kB | 75 kB (−53 %) |
| En tur | 1,8 s (−5 %) | 0,01 | 60 kB (−59 %) | 0 kB | 70 kB (−56 %) |

Vikterna var exakt desamma i alla tre körningarna. LCP varierade mellan 1,5 och 1,9 s och ska läsas som en storleksordning. Guidesidan har nu en bild (före: 0 kB, efter #104: 5 kB) och väger ändå 53 % mindre än före. Den största enskilda vinsten var gzip (#100 och #102). Lata routes (#101) och startsidans fråga (#103) flyttade sina siffror, men lite i totalen.

## Budgeten

Gränserna i `lighthouserc.json` under `assert`, satta strax över efter-värdena. Det tyngsta av de tre sidorna avgör, eftersom samma gräns gäller alla tre:

- **`total-byte-weight <= 85000` (`error`):** ~85 kB. Den tyngsta sidan, en guide, väger 77 074 byte, så marginalen är ~10 %. Det räcker för en ny vy eller lite mer text, men inte för en okomprimerad bild eller ett nytt tungt bibliotek: en enda original-JPEG (~1 MB) eller att gzip försvinner (JS 62 → 150 kB) slår i taket direkt. Före optimeringarna var gränsen 200 kB.
- **`resource-summary:script:size <= 66000` (`error`):** ~66 kB överförd JavaScript. Den tyngsta sidan har 62 350 byte (huvudbundlen plus vyns chunk), så marginalen är ~6 %. Mindre marginal än totalen, eftersom det är JS vi vill hålla emot: ett bibliotek på några kB gzippat går igenom, ett på 10 kB gör det inte. Före optimeringarna var gränsen 165 kB.
- **`cumulative-layout-shift <= 0.1` (`error`):** Googles gräns för bra visuell stabilitet. Vi har 0 till 0,008 i alla nio körningarna (tre sidor, tre gånger), så den håller som `error`. Den fångar till exempel en bild utan `width`/`height`: den naiva versionen av guidebilderna gav 0,23.
- **`largest-contentful-paint <= 2500` (`warn`):** Googles gräns för bra LCP. Vi ligger på 1,5–1,9 s. Den är `warn`, inte `error`, eftersom tiden varierar med vilken runner jobbet får, medan vikterna är exakt desamma varje gång.

**Röd pipelinekörning där budgeten sa nej (med labbets ursprungliga gräns på `150000` byte för `resource-summary:script:size`, mot faktiska `150103` byte):**
https://github.com/utpost-team/utpost/actions/runs/46844636759/job/143333671506

## Det vi lät vara

*En eller två saker ni såg men inte lagade, och varför. En flaskhals man känner till och har valt att leva med är också ett beslut.*

- **LCP väntar på JavaScript och sedan på GraphQL.** Appen ritas i browsern (CSR): HTML:en är en tom `<div id="app">`, så inget av sidans innehåll syns förrän bundlen (~60 kB) är hämtad och körd och GraphQL-svaret har kommit. På startsidan är LCP-elementet notistexten, och den kan inte ritas tidigare än så utan att vi ritar på servern. Vi lever med det: LCP ligger på 1,5–1,9 s i Lighthouses mobilmodell, under 2,5 s. Valet är motiverat i `docs/decisions/rendering.md`.
- **GraphQL-svaren cachas inte.** `/graphql` har `Cache-Control: no-store` (M8: svar med token eller personuppgifter ska aldrig cachas), och frågorna går som POST. Även guidelistan, som är likadan för alla, hämtas därför om vid varje besök. Att cacha de publika frågorna skulle kräva GET-frågor och olika cacheregler per fråga, alltså en ändring i säkerhetsmodellen från M8, för svar som efter gzip är 1–2 kB. Det lönar sig inte i dag.
