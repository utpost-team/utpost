# Utpost: rapport

Teamrepo: https://github.com/utpost-team/utpost · Skriven mot taggen `M12` · I teamet: Andreas Stratmann, Ernest Issa, Miran Dinc, YoViking

## 1 Utpost före och efter

Full status för inventeringen (25 rader) står i [`docs/debt.md`](debt.md). Här de tolv första ur M0-tabellen:

| # | Skulden vi ärvde | Status | Var det syns |
|---|---|---|---|
| 1 | `/api/tours` skickade lösenordshashar | betald | [#85](https://github.com/utpost-team/utpost/pull/85), `publicUser` |
| 2 | Lösenord i klartext | betald | [#85](https://github.com/utpost-team/utpost/pull/85), `api/src/lib/password.js` |
| 3 | SQL-injektion i guide-sök | betald | [#85](https://github.com/utpost-team/utpost/pull/85), `guides.ts` |
| 4 | Hemligheter i koden | betald | [#75](https://github.com/utpost-team/utpost/pull/75), `config.js` + Azure-secrets |
| 5 | Login returnerade hela user-raden | betald | [#85](https://github.com/utpost-team/utpost/pull/85) |
| 6 | `DELETE /tours` utan auth | betald | [#85](https://github.com/utpost-team/utpost/pull/85) |
| 7 | Orenad HTML / `v-html` | betald | [#96](https://github.com/utpost-team/utpost/pull/96), CMS + `RichBlocks.vue` |
| 8 | N+1 i turlistan | delvis | DataLoader [#67](https://github.com/utpost-team/utpost/pull/67); REST kan fortfarande vara tung |
| 9 | Saknat index på `tour_logs` | delvis | Mongo-index via `migrate:logs`; Postgres-tabellen kvar |
| 10 | Inga foreign keys | kvar | `api/src/db/schema.js` / `migrate.js` |
| 11 | Drizzle oanvänd, rå SQL i routes | kvar | `db/client.js` vs `pool` i routes |
| 12 | Rå SQL-migrationer i stället för Drizzle | kvar | `api/src/db/migrate.js` |

## 2 Arkitekturen i dag

Skissen: [README · Arkitektur](https://github.com/utpost-team/utpost/blob/main/README.md#arkitektur) (Mermaid).

Klienten är Vue 3 i nginx och proxar `/api` och `/graphql` till Express. GraphQL (yoga) läser guider/användare ur Postgres och turloggar ur Mongo; REST sköter auth, health och bildupload. Guidetext och notiser kommer från Contentful in i API:et (cache + webhook). Bildvarianter byggs av Azure Function `process-image`. Staging är en Azure Container App med fyra sidecars (client, api, Postgres, Mongo) som skalar till noll. Pipelinen (Quality, Build, Integration, Säkerhet, Prestanda, Image) måste vara grön för merge; deploy till staging och Functions körs vid push till `main`. Detaljer: [`docs/pipeline.md`](pipeline.md), [`docs/decisions/`](decisions/).

## 3 Tre beslut vi står för

### Hosting: Azure Container Apps till noll
Vi kör staging som Consumption med sidecars och seed vid kallstart. Alternativet var App Service/VM som alltid är varm (kostar dygnet runt) eller Cloud Run (kräver eget GCP-konto). **Priset** är ~30 s kallstart och att testdata försvinner vid varje start. [docs/decisions/hosting.md](decisions/hosting.md)

### Databas: Mongo för turloggar, Postgres för övrigt
Mätpunkterna bäddas in per tur i Mongo; users/guides stannar i Postgres. Alternativet var att behålla allt i Postgres med bättre joins/index. **Priset** är två databaser att drifta och en spegel (`migrate:logs`) tills REST också läser Mongo. [docs/decisions/databas.md](decisions/databas.md)

### Rendering: CSR kvar, ingen SSR för guider
Guidesidorna ritas i browsern; vi gjorde bundlen och svaren lätta i stället (gzip, lazy routes, WebP). Alternativet var Nuxt/SSR för `/guider/**`. **Priset** är tom HTML för sökmotorer (`Vite App`) tills LCP eller SEO kräver byte. [docs/decisions/rendering.md](decisions/rendering.md) · [docs/performance.md](performance.md)

## 4 Kända brister och vad vi hade gjort annorlunda

Lista: [`docs/known-issues.md`](known-issues.md). Viktigast: kallstart + seed om (medvetet stagingval), utloggning vid omladdning (token bara i minne), ingen rate limit på login, GraphiQL på i staging, ofullständig logg-migrering (#25 i debt).

**Vad vi vet nu:** skal-till-noll och “gratis staging” såg billigt ut i M6, men det tvingar oss att väcka appen före varje demo och gör att skapad data aldrig överlever. **I stället** hade vi tidigt satt en managed Postgres (eller volym) även i staging, och sparat seed-om till en manuell knapp – samma kod, mindre överraskning på redovisningen.

## 5 Kursmålen i repot

| Kursmål | Var det syns |
|---|---|
| Fullstack 10 · SQL och/eller NoSQL | [docs/decisions/databas.md](decisions/databas.md), [#68](https://github.com/utpost-team/utpost/pull/68), `migrate-logs.js` |
| Fullstack 11 · GraphQL-API | [#64](https://github.com/utpost-team/utpost/pull/64), `api/src/graphql/`, [#70](https://github.com/utpost-team/utpost/pull/70) |
| Fullstack 12 · TypeScript fullstack | `@utpost/shared`, `client/` + `vue-tsc`, [#50](https://github.com/utpost-team/utpost/pull/50), [#49](https://github.com/utpost-team/utpost/pull/49) |
| Fullstack 13 · AI säkert/etiskt/hållbart | [docs/decisions/ai-granskning.md](decisions/ai-granskning.md), [#106](https://github.com/utpost-team/utpost/pull/106), [#109](https://github.com/utpost-team/utpost/pull/109) |
| Fullstack 14 · OWASP / säkra mönster | [docs/security.md](security.md), [#85](https://github.com/utpost-team/utpost/pull/85), [#89](https://github.com/utpost-team/utpost/pull/89) |
| Fullstack 15 · Tolka AI-genererad kod | [#107](https://github.com/utpost-team/utpost/pull/107) TourSearchFilter, [docs/ai-in-pipeline.md](ai-in-pipeline.md) |
| Fullstack 16 · Routing och state | `client/src/router/`, Pinia `auth.ts`, [#86](https://github.com/utpost-team/utpost/pull/86), [#40](https://github.com/utpost-team/utpost/pull/40) |
| Fullstack 17 · Webbtjänst i valt ramverk | `client/` Vue-vyer, [#76](https://github.com/utpost-team/utpost/pull/76), staging-URL i README |
| Fullstack 18 · Headless CMS | [docs/decisions/cms.md](decisions/cms.md), [#93](https://github.com/utpost-team/utpost/pull/93)–[#97](https://github.com/utpost-team/utpost/pull/97) |

## 6 Bidrag per person

Var och en skriver sitt eget stycke. Länkarna pekar på mergade (eller öppna) PR:ar i teamrepot.

### Andreas Stratmann
- [#78](https://github.com/utpost-team/utpost/pull/78): Deploy → Azure staging i pipelinen
- [#75](https://github.com/utpost-team/utpost/pull/75): JWT-hemligheten ur koden och roterad
- [#89](https://github.com/utpost-team/utpost/pull/89): jobbet Säkerhet (audit, Trivy, ZAP)
- [#96](https://github.com/utpost-team/utpost/pull/96) / [#97](https://github.com/utpost-team/utpost/pull/97): guidesidan ur CMS + CMS-beslut
- [#100](https://github.com/utpost-team/utpost/pull/100)–[#105](https://github.com/utpost-team/utpost/pull/105): M10-prestanda (gzip, lazy routes, bilder, docs)

### Ernest Issa
- [#86](https://github.com/utpost-team/utpost/pull/86): klientauth – token i minne, skyddade routes, ingen `localStorage` (skuld 18)
- [#111](https://github.com/utpost-team/utpost/pull/111): M12 feature freeze – known-issues, debt-status, demo, README-arkitektur, beslut “byta”-rubriker
- Granskade/mergade bland annat [#89](https://github.com/utpost-team/utpost/pull/89), [#91](https://github.com/utpost-team/utpost/pull/91), [#92](https://github.com/utpost-team/utpost/pull/92) (Säkerhet-kedjan i M8)

### Miran Dinc
- [#67](https://github.com/utpost-team/utpost/pull/67): DataLoader + `databasfragor` (N+1)
- [#68](https://github.com/utpost-team/utpost/pull/68): turloggar till Mongo, GraphQL läser Mongo
- [#69](https://github.com/utpost-team/utpost/pull/69): urql + GraphQL Code Generator
- [#70](https://github.com/utpost-team/utpost/pull/70) / [#71](https://github.com/utpost-team/utpost/pull/71): integrationstester + Integration-jobbet i CI

### YoViking
- [#85](https://github.com/utpost-team/utpost/pull/85): M8 säkerhetsfixar (hash, authz, validering, wrap)
- [#93](https://github.com/utpost-team/utpost/pull/93) / [#94](https://github.com/utpost-team/utpost/pull/94): CMS-lager + webhook
- [#99](https://github.com/utpost-team/utpost/pull/99): Prestanda-jobbet och Lighthouse-budget
- [#107](https://github.com/utpost-team/utpost/pull/107) / [#109](https://github.com/utpost-team/utpost/pull/109): AI-genererad TourSearchFilter + AI-beslut/utvärdering
- [#108](https://github.com/utpost-team/utpost/pull/108): profil `myTours` (skuld 20)
