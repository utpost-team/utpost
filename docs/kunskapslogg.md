# Kunskapslogg – Miran Dinc

Cloud, CI/CD och arbetsmetodik + Avancerad fullstackutveckling, v. 38–51 2026.
Teamrepo: [utpost-team/utpost](https://github.com/utpost-team/utpost). Mitt GitHub-konto: `Mirko143-spec`.

## Sammanfattning

| Kursmål | Post i vecka | Var det syns i mitt arbete | Siktar på VG |
|---|---|---|---|
| Cloud 1 – hostinglösningar | 44 | [`docs/decisions/hosting.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/hosting.md), jobbet *Image* som väntar på mitt Integration-jobb ([#71](https://github.com/utpost-team/utpost/pull/71)) | – |
| Cloud 2 – Serverless | 45 | Granskade och godkände [#87](https://github.com/utpost-team/utpost/pull/87) (`docs/decisions/serverless.md`) | – |
| Cloud 3 – CI | 39 | [#30](https://github.com/utpost-team/utpost/pull/30) (lint-, format- och testscripten som CI kör), [#71](https://github.com/utpost-team/utpost/pull/71) (jobbet Integration) | – |
| Cloud 4 – Docker/containrar | 41 | [#71](https://github.com/utpost-team/utpost/pull/71) (Postgres och Mongo som service-containrar i CI), [#70](https://github.com/utpost-team/utpost/pull/70) (tester mot compose-databaserna) | – |
| Cloud 5 – automatiserade tester | 40 | [#70](https://github.com/utpost-team/utpost/pull/70), `api/src/graphql/server.test.js` | – |
| Cloud 6 – kvalitetssäkring | 40 | [#71](https://github.com/utpost-team/utpost/pull/71) (Integration som required check), granskningar av #37, #38, #39 | – |
| Fullstack 1 – NoSQL | 41 | [#68](https://github.com/utpost-team/utpost/pull/68), `api/src/db/migrate-logs.js` | – |
| Fullstack 2 – GraphQL | 42 | [#66](https://github.com/utpost-team/utpost/pull/66), [#67](https://github.com/utpost-team/utpost/pull/67), `api/src/graphql/loaders.js` | – |
| Fullstack 3 – TypeScript | 40 | [#69](https://github.com/utpost-team/utpost/pull/69), `client/codegen.ts`, `client/src/gql/` | – |
| Fullstack 4 – ramverk (Vue) | 38 | [#30](https://github.com/utpost-team/utpost/pull/30), `client/eslint.config.js`, `client/vitest.config.js` | – |
| Fullstack 5 – routing och state | 39 | [#69](https://github.com/utpost-team/utpost/pull/69), `client/src/urql.ts`, `client/src/router/index.js` | – |
| Fullstack 6 – rendering | 48 | [`docs/decisions/rendering.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/rendering.md) | – |
| Fullstack 7 – prestanda och struktur | 48 | [#67](https://github.com/utpost-team/utpost/pull/67) (135 → 4 databasfrågor), [`docs/performance.md`](https://github.com/utpost-team/utpost/blob/main/docs/performance.md) | – |
| Fullstack 8 – OWASP | 46 | [#70](https://github.com/utpost-team/utpost/pull/70) (test för inloggningskravet på `createTour`), granskade [#85](https://github.com/utpost-team/utpost/pull/85) och [#88](https://github.com/utpost-team/utpost/pull/88) | – |
| Fullstack 9 – headless CMS | 47 | [`docs/decisions/cms.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/cms.md) | – |

Jag siktar inte på VG, så Fullstack 19 och 20 och Cloud 12 och 13 är inte med.

---

## Vecka 38 – Ramverket och arbetssättet
**Kursmål:** Fullstack 4 (ramverk)

### Vad jag förstått
Vue bygger sidan av komponenter. Varje `.vue`-fil har mall, script och stil på samma ställe, och mallen ritas om av sig själv när reaktiv data (`ref`) ändras. Man skriver alltså vad som ska synas, inte hur DOM:en ska uppdateras. Det märktes när vi flyttade från React-klienten i `web/` till Vue: strukturen med vyer, komponenter och en router är nästan densamma, men Vue sköter reaktiviteten åt en. Ramverket bestämmer också mycket av verktygen runt omkring, till exempel att vi kör Vite, Vitest och `eslint-plugin-vue`.

### Var det syns i mitt arbete
[PR #30](https://github.com/utpost-team/utpost/pull/30): jag satte upp lint (`client/eslint.config.js` med `eslint-plugin-vue`), Prettier (`client/.prettierrc.json`), Vitest (`client/vitest.config.js`) och scripten `lint`, `format`, `test` och `build` för Vue-klienten.

### Kvar att förstå
Skillnaden mellan Options API och `<script setup>` när en komponent blir stor.

### Siktar på VG
Nej.

---

## Vecka 39 – Routing, state och CI
**Kursmål:** Fullstack 5 (routing och state) · Cloud 3 (CI)

### Vad jag förstått
Fullstack 5: routern (`client/src/router/index.js`) kopplar en adress till en vy utan att sidan laddas om, och en route som `/guider/:slug` ger vyn en parameter att hämta data med. State är data som flera delar av appen behöver. Inloggningen ligger i en Pinia-store, men det mesta vi visar är data från servern, och den hålls av urql. Med `cacheExchange` kommer en vy man redan besökt direkt ur cachen i stället för att hämtas igen.

Cloud 3: CI betyder att varje push och PR byggs och testas automatiskt på en ren maskin, så att ingen kan merga kod som bara fungerar på sin egen dator. Vår pipeline i GitHub Actions kör `npm ci`, lint, format, typkontroll, tester och bygge. Det kör samma scripts som vi kör lokalt, därför spelade det roll att de fanns och fungerade.

### Var det syns i mitt arbete
Fullstack 5: [PR #69](https://github.com/utpost-team/utpost/pull/69), `client/src/urql.ts`. Jag mätte att startsidan och Turer gör ett `POST /graphql` var första gången och noll när man klickar fram och tillbaka (README, B1).
Cloud 3: [PR #30](https://github.com/utpost-team/utpost/pull/30), scripten som jobbet *Quality* kör. [PR #71](https://github.com/utpost-team/utpost/pull/71), jobbet *Integration* i `.github/workflows/ci.yml`.

### Kvar att förstå
När något ska ligga i en Pinia-store och när det räcker med urqls cache.

### Siktar på VG
Nej.

---

## Vecka 40 – TypeScript och kvalitetssäkring
**Kursmål:** Fullstack 3 (TypeScript) · Cloud 5 (automatiserade tester) · Cloud 6 (kvalitetssäkring)

### Vad jag förstått
Fullstack 3: TypeScript kontrollerar typerna innan koden körs, så fel som ett felstavat fältnamn eller ett värde som kan vara `null` syns vid typkontrollen i stället för i webbläsaren. Det blir starkast när typerna inte skrivs för hand. Med GraphQL Code Generator genereras typerna ur schemat och frågorna, så om någon tar bort ett fält i API:et blir klienten röd direkt.

Cloud 5: automatiska tester körs i pipelinen vid varje PR, så ett fel stoppas innan merge. Det viktiga är att testet kan bli rött när koden faktiskt är fel. Därför kopplade jag bort DataLoadern tillfälligt och såg N+1-testet falla.

Cloud 6: kvalitetssäkring är mer än tester. Det är lint, formatering, typkontroll, att en annan person godkänner PR:en och att `main` har regler (ruleset) som kräver gröna jobb. Inget av det hjälper om det går att hoppa över, därför är jobben *required checks*.

### Var det syns i mitt arbete
Fullstack 3: [PR #69](https://github.com/utpost-team/utpost/pull/69), `client/codegen.ts` och `client/src/gql/`. Bevisat på en branch: när `displayName` togs bort ur schemat stannade `npm run typecheck` på `Cannot query field "displayName" on type "User".`
Cloud 5: [PR #70](https://github.com/utpost-team/utpost/pull/70), sex integrationstester i `api/src/graphql/server.test.js`. Med loadern bortkopplad: `expected 53 to be 4`.
Cloud 6: [PR #71](https://github.com/utpost-team/utpost/pull/71). `Integration` lades till som required check bredvid Quality, Build och Image (står i `docs/pipeline.md`). Jag granskade och godkände även #37, #38 och #39.

### Kvar att förstå
Hur man vet att ett test testar rätt sak och inte bara gör testsviten grön.

### Siktar på VG
Nej.

---

## Vecka 41 – NoSQL och containrar
**Kursmål:** Fullstack 1 (NoSQL) · Cloud 4 (Docker)

### Vad jag förstått
Fullstack 1: i en dokumentdatabas som MongoDB lägger man det som läses tillsammans i samma dokument. En turs mätpunkter tillhör bara den turen, läses alltid med den och ändras aldrig, så de bäddas in i turdokumentet. I Postgres var de en rad per punkt i `tour_logs`. Användare och guider delas av många turer och stannar i Postgres. NoSQL är alltså inte bättre i allmänhet, utan passar när datan har en dokumentform.

Cloud 4: en container paketerar appen med allt den behöver, så den kör likadant lokalt, i CI och i molnet. `compose.yml` startar api, klient, Postgres och Mongo med ett kommando. I CI använde jag samma images (`postgres:16`, `mongo:8.2`) som service-containrar, så testerna går mot samma databasversioner som lokalt.

### Var det syns i mitt arbete
Fullstack 1: [PR #68](https://github.com/utpost-team/utpost/pull/68), `api/src/db/migrate-logs.js`. Skriptet skriver ett dokument per tur med `replaceOne` och upsert, så det går att köra om, och det verifierar antalet: `dokument 200/200, mätpunkter 5909/5909, Verifierat`. `Tour.logs` i GraphQL läser nu Mongo.
Cloud 4: [PR #71](https://github.com/utpost-team/utpost/pull/71), services med healthchecks i jobbet Integration. [PR #70](https://github.com/utpost-team/utpost/pull/70), testerna kördes lokalt mot compose-databaserna.

### Kvar att förstå
Hur man migrerar data när appen redan kör i produktion, utan att något försvinner.

### Siktar på VG
Nej.

---

## Vecka 42 – GraphQL
**Kursmål:** Fullstack 2 (GraphQL)

### Vad jag förstått
I GraphQL frågar klienten efter exakt de fält den behöver, i ett anrop, mot ett typat schema. Det löser över-hämtning: turlistan behöver inte få alla mätpunkter. Men det flyttar problemet till servern. Varje fält har en resolver, och om `Tour.user` slår upp användaren en gång per tur blir det N+1-frågor. DataLoader samlar alla `load(id)` under samma anrop till en fråga med `= any($1)` och ger tillbaka svaren i nycklarnas ordning. Loaders ska skapas per anrop, annars delar olika användare cache.

### Var det syns i mitt arbete
[PR #66](https://github.com/utpost-team/utpost/pull/66): jag mätte frågan `Turer` före ändringen, 135 databasfrågor (1 + 50 + 34 + 50).
[PR #67](https://github.com/utpost-team/utpost/pull/67): `api/src/graphql/loaders.js` och `extensions.databasfragor` i svaret. Samma fråga kostar nu 4.

### Kvar att förstå
Hur man begränsar hur djupa eller dyra frågor en klient får skicka.

### Siktar på VG
Nej.

---

## Vecka 43 – GraphQL i klienten
**Kursmål:** fri post

### Vad jag gjorde och förstod
Jag bytte vår egen `gql()`-hjälpare mot urql och codegen ([PR #69](https://github.com/utpost-team/utpost/pull/69)). `HomeView` och `ToursView` hämtar med `useQuery`, och testerna mockar `@urql/vue` med testdata typad efter den genererade `TurerQuery`. Kedjan blir schema → fråga → typ → vy, och ett fel någonstans i den stoppar Quality. Rotens `typecheck` kör codegen först, så det behövdes ingen ändring i `ci.yml`.

---

## Vecka 44 – Hosting och moln
**Kursmål:** Cloud 1 (hostinglösningar)

### Vad jag förstått
Hosting går från IaaS, där vi själva sköter en VM med OS-patchar och certifikat, till PaaS och serverless containrar, där vi bara lämnar en image. Vi kör staging i Azure Container Apps eftersom den tar våra färdiga images, skalar till noll och kostar 0 kr inom gratiskvoten. Priset är en kallstart på ungefär 28 s. AWS Fargate och App Service kör dygnet runt och kostar då pengar även när ingen använder appen. Google Cloud Run hade fungerat lika bra tekniskt, men krävde ett eget konto med betalkort. Det enda som låser oss vid Azure är `infra/azure/` och deploysteget. Imagerna vet inte var de kör.

### Var det syns i mitt arbete
[`docs/decisions/hosting.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/hosting.md) (teamets beslut). Min del i kedjan: jobbet *Image*, som deployen bygger på, väntar på mitt Integration-jobb (`needs: [quality, build, integration]`, [PR #71](https://github.com/utpost-team/utpost/pull/71)). Därför deployas aldrig ett API vars integrationstester är röda.

### Kvar att förstå
Vad som faktiskt händer under kallstarten, och hur man skulle korta den.

### Siktar på VG
Nej.

---

## Vecka 45 – Serverless
**Kursmål:** Cloud 2 (Serverless Framework)

### Vad jag förstått
Serverless betyder att man lämnar en funktion och plattformen startar den vid varje anrop, skalar ut och betalar per körning. Vi flyttade bildbearbetningen ut ur API:et, eftersom Node bara har en tråd för JavaScript och bildarbetet blockerade allt annat. `/api/health` gick från ungefär 1 s till 8 ms under last. Serverless Framework är ett verktyg där hela tjänsten beskrivs i `serverless.yml` (provider, functions, events) och deployas med `sls deploy`. v4 stöder bara AWS, därför använde vi Azure Functions med `az` och Core Tools i stället.

### Var det syns i mitt arbete
Jag granskade och godkände [PR #87](https://github.com/utpost-team/utpost/pull/87) med [`docs/decisions/serverless.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/serverless.md).

### Kvar att förstå
När kallstarten blir ett verkligt problem för användaren.

### Siktar på VG
Nej.

---

## Vecka 46 – OWASP
**Kursmål:** Fullstack 8 (OWASP)

### Vad jag förstått
OWASP Top 10 är en lista över de vanligaste säkerhetsriskerna i webbappar. Den vi hade mest av var A01 Broken Access Control: endpoints som ändrade data utan att kontrollera vem som anropade. Kontrollen måste sitta i API:et, eftersom klientens route guard bara är UX och går att kringgå med `curl`. Andra hål vi lagade var lösenord i klartext (A04, nu scrypt med salt) och SQL byggd med strängkonkatenering i sökningen (A05, nu parametriserad).

### Var det syns i mitt arbete
[PR #70](https://github.com/utpost-team/utpost/pull/70): mitt test att `createTour` utan token ger `UNAUTHENTICATED`, och att ingen rad skapades i databasen. Det är A01 på GraphQL-sidan.
Jag granskade och godkände [PR #85](https://github.com/utpost-team/utpost/pull/85) (hashning, parametriserad sökning, ägarkontroll) och [PR #88](https://github.com/utpost-team/utpost/pull/88) (`PUT /api/guides/:id` kräver rollen editor). Genomgången står i [`docs/security.md`](https://github.com/utpost-team/utpost/blob/main/docs/security.md).

### Kvar att förstå
Rate limiting på inloggningen (A06), som vi lät vara.

### Siktar på VG
Nej.

---

## Vecka 47 – Headless CMS
**Kursmål:** Fullstack 9 (headless CMS)

### Vad jag förstått
Ett headless CMS har bara redigering och ett API, ingen egen frontend. Redaktionen skriver i Contentful, och vårt API hämtar innehållet och lämnar det vidare via GraphQL. Gränsen vi drog: text som en människa skriver och läser är innehåll och ligger i CMS:et. Det appen filtrerar och sorterar på (region, längd, publicerad) är data och stannar i Postgres. Guidetexten kommer som rich text-data och ritas av en komponent, så `v-html` och risken för inklistrade skript försvann.

### Var det syns i mitt arbete
[`docs/decisions/cms.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/cms.md) (teamets beslut). Guidesidan `GuideDetailView` läser texten genom samma GraphQL-API som jag byggde loaders för i M5.

### Kvar att förstå
Hur förhandsgranskning av utkast fungerar säkert, utan att utkasten blir publika.

### Siktar på VG
Nej.

---

## Vecka 48 – Rendering, prestanda och struktur
**Kursmål:** Fullstack 6 (rendering) · Fullstack 7 (prestanda och struktur)

### Vad jag förstått
Fullstack 6: med CSR skickar servern en tom `<div id="app">` och webbläsaren ritar sidan när JavaScriptet och datan har kommit. Med SSR ritar servern HTML:en vid varje besök, och med SSG byggs sidorna i förväg. Vi stannade på CSR. LCP ligger redan under 2,5 s, och SSR skulle kräva en Node-server till. Det vi förlorar är att sökmotorer och delade länkar inte ser innehållet, och att en guide som saknas svarar `200`.

Fullstack 7: prestanda ska mätas före och efter, annars vet man inte vad som hjälpte. Den största vinsten i klienten var gzip (JavaScript 147 → 60 kB). På serversidan var min insats antalet databasfrågor, som också är prestanda fast det inte syns i Lighthouse. Struktur för mig är att lägga koden där den hör hemma: en loader per relation i en egen fil och ett räknande `query` i `context`, så att resolvers inte vet något om batchning.

### Var det syns i mitt arbete
Fullstack 6: [`docs/decisions/rendering.md`](https://github.com/utpost-team/utpost/blob/main/docs/decisions/rendering.md) (teamets beslut).
Fullstack 7: [PR #66](https://github.com/utpost-team/utpost/pull/66) och [PR #67](https://github.com/utpost-team/utpost/pull/67) (mätt 135 → 4, `extensions.databasfragor` i varje svar), [`docs/performance.md`](https://github.com/utpost-team/utpost/blob/main/docs/performance.md) för klientsidan.

### Kvar att förstå
Varför LCP varierar mellan körningar när vikterna är exakt desamma.

### Siktar på VG
Nej.

---

## Vecka 49 – AI i flödet
**Kursmål:** Fullstack 19 – gäller bara VG, och jag siktar inte på VG.

Jag granskade och godkände [#106](https://github.com/utpost-team/utpost/pull/106)–[#109](https://github.com/utpost-team/utpost/pull/109) (AI-skripten, workflowet och utvärderingen).

---

## Vecka 50 – Tekniska motiveringar
**Kursmål:** fri post

Det jag tar med mig är att mäta först. I M5 skrev jag ner 135 databasfrågor innan jag rörde koden, och 4 efteråt. Det gjorde att PR:en gick att granska på siffror i stället för på känsla, och integrationstestet låser fast siffran så att den inte glider tillbaka.
