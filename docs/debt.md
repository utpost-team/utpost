# Skuldinventering

Listan skrevs gemensamt före M0 (ursprungliga anteckningar: `docs/debt-original-notes.md`). Rangordning efter risk. **Status** uppdaterad till M12 (feature freeze).

> **M6:** `web/` är borttagen. Sökvägar under `web/` är historik. Vyerna lever i `client/`.

**Status:** `betald` = åtgärdad och synlig i kod/PR · `delvis` = något gjort, resten står under *Återstår* · `kvar` = orörd eller medvetet uppskjuten.

| # | Vad | Allvar | Status | Pekare | Återstår (om delvis/kvar) |
|---|-----|--------|--------|--------|---------------------------|
| 1 | `GET /api/tours` skickade hela `users`-raden inkl. lösenordshash | Hög | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `publicUser` i `api/src/lib/auth.js`; GraphQL exponerar inte `password_hash` (`api/src/graphql/schema.js`) | |
| 2 | Lösenord lagras/jämförs i klartext (`plaintext:…`) | Hög | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `api/src/lib/password.js` (scrypt + `timingSafeEqual`); `docs/security.md` A04 | |
| 3 | SQL-injektion i guide-sök (`ilike '%${q}%'`) | Hög | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), parametriserad `$1` + `searchSchema` i `api/src/routes/guides.ts` | |
| 4 | Hemligheter committade i klartext (`jwtSecret`, DB-sträng) | Hög | **betald** | [#75](https://github.com/utpost-team/utpost/pull/75) / M6, `api/src/config.js` läser `JWT_SECRET` ur miljön; Azure-secrets via `infra/azure/skapa-staging.sh` | |
| 5 | Login/register skickade tillbaka hela användarraden | Hög | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `publicUser`; test i `api/src/routes/routes.test.js` | |
| 6 | `DELETE /api/tours/:id` saknade auth | Hög | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `requireUser` + ägarkontroll; `docs/security.md` A01 | |
| 7 | Redaktionell HTML orenad via `v-html` / `dangerouslySetInnerHTML` | Hög | **betald** | [#96](https://github.com/utpost-team/utpost/pull/96), `docs/decisions/cms.md`; `RichBlocks.vue` + `RichText.vue` (CMS-data som block/text, inte rå HTML från Postgres) | |
| 8 | N+1 i `GET /api/tours` (seriella queries) | Medel | **delvis** | GraphQL `Turer` batchas med DataLoader (`api/src/graphql/loaders.js`), regressionstest i Integration; README M5 | REST `/api/tours` kan fortfarande vara tung om den används; klienten går via GraphQL |
| 9 | `tour_logs` saknade index på `tour_id` | Medel | **delvis** | Loggarna speglas till Mongo med index på `tour_id` (`migrate-logs.js`); GraphQL läser Mongo | Postgres-tabellen `tour_logs` finns kvar som källa tills REST/migrering är klar (#25) |
| 10 | Inga foreign keys mellan tabellerna | Medel | **kvar** | `api/src/db/schema.js` / `migrate.js` – fortfarande `integer()` utan `.references()` | Constraints planerade i databas.md; appen förlitar sig på kodkontroller |
| 11 | Drizzle exporteras men routes kör rå SQL via `pool` | Medel | **kvar** | `api/src/db/client.js` vs routes som importerar `pool` | En klientväg; låg prio mot GraphQL + Mongo |
| 12 | Tabeller skapas med rå SQL, inte Drizzle-migrationer | Medel | **kvar** | `api/src/db/migrate.js` | Risk för drift schema ↔ SQL; fungerar i seed/boot |
| 13 | Ingen felhantering i API-anrop | Medel | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `wrap()` + felhanterare i `api/src/app.js` | |
| 14 | Ingen validering av request body | Medel | **betald** | M8, `api/src/lib/validate.js` + `schemas.js`; `docs/security.md` | |
| 15 | Bildskalning synkront i request-handlern | Medel | **betald** | M7, Azure Function `process-image`; `docs/decisions/serverless.md`; `api/src/routes/photos.js` | |
| 16 | Body-gräns 50 mb | Medel | **betald** | [#85](https://github.com/utpost-team/utpost/pull/85), `express.json({ limit: '1mb' })` | |
| 17 | Tre sätt att hämta data i frontend | Medel | **betald** | `web/` borttagen M6; `client/` använder urql för GraphQL + `api.ts` för auth/photos | |
| 18 | Auth-token i `localStorage` | Medel | **betald** | [#86](https://github.com/utpost-team/utpost/pull/86), `client/src/lib/token.ts` (bara minne); `docs/security.md` | |
| 19 | `requireUser` inkonsekvent | Medel | **betald** | M8, tabell i `docs/security.md` (skrivande routes kräver token + ägare/roll) | |
| 20 | Profile hämtar alla turer och filtrerar i klienten | Medel | **betald** | [#108](https://github.com/utpost-team/utpost/pull/108), `Query.myTours` + `ProfileView.vue` | |
| 21 | Två knapp-komponenter i `web/` | Låg | **betald** | `web/` borttagen M6; Vue-klienten har ett CSS-mönster | |
| 22 | `express` på 4.x, inte 5 | Låg | **kvar** | `api/package.json` | Ingen akut sårbarhet enligt Säkerhet-jobbet; uppgradering skjuts |
| 23 | Magiska CSS-värden utan tokens | Låg | **delvis** | `client/src/assets/main.css` har CSS-variabler för Utpost | Inte alla ytor konsekventa; se TourSearchFilter-refaktor |
| 24 | Hela kodbasen JavaScript | Låg | **delvis** | `client/` TypeScript + `vue-tsc`; `api/` delvis TS (`guides.ts`); `@utpost/shared` | Många API-filer fortfarande JS |
| 25 | Turloggar i både Postgres och Mongo | Medel | **delvis** | M5 `migrate:logs` + GraphQL-loaders; `docs/decisions/databas.md` *Läget efter M5* | REST/källa i Postgres; ta bort `tour_logs` när REST läser Mongo. Syns även i `docs/known-issues.md` #9 |

## Mest brådskande (historik från M0)

Punkt 1–2 var tyngst vid inventeringen (hashar + klartext). De är **betalda** sedan M8. Kvarvarande medelhöga poster är mest databasens ofullständiga migrering (#10, #11, #12, #25) – dokumenterade, inte kritiska för v1.0.
