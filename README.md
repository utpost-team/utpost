# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

**Staging (molnet):** https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io  
**Health:** `curl -s https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io/api/health`  
**Seedade konton (lokal seed / staging efter kallstart):** `medlem@utpost.se` / `hemligt123`, `redaktor@utpost.se` / `hemligt123`

## Dokumentation

| Fil | Innehåll |
| --- | --- |
| [`docs/pipeline.md`](docs/pipeline.md) | CI-jobb, ruleset, tider |
| [`docs/security.md`](docs/security.md) | Auth, OWASP, skanning |
| [`docs/testing.md`](docs/testing.md) | Teststrategi |
| [`docs/performance.md`](docs/performance.md) | Lighthouse före/efter, budget |
| [`docs/debt.md`](docs/debt.md) | Skuldinventering med status |
| [`docs/known-issues.md`](docs/known-issues.md) | Kända brister i v1.0 |
| [`docs/demo.md`](docs/demo.md) | Körschema för redovisningen |
| [`docs/rapport.md`](docs/rapport.md) | Projektrapport (slutexamination) |
| [`docs/decisions/`](docs/decisions/) | Hosting, databas, API-stil, CMS, serverless, rendering, AI-granskning |

## Arkitektur

```mermaid
flowchart LR
  B[Webbläsaren] --> K["Klienten: Vue i nginx"]
  K -->|"/api, /graphql"| A["API: Express + GraphQL"]
  A --> P[("Postgres")]
  A --> M[("MongoDB")]
  A -->|"guider och notiser"| C["Contentful"]
  C -->|"webhook"| A
  A -->|"bildvarianter"| F["Azure Function: process-image"]
  subgraph ACA["Azure Container Apps staging"]
    K
    A
    P
    M
  end
  G["GitHub Actions"] -->|"images till GHCR, deploy"| ACA
  G -->|"deploy"| F
```

**Var det kör.** Lokalt: fyra compose-tjänster (`postgres`, `mongo`, `api`, `client`) – se *Kom igång*. I molnet: samma api- och client-images som sidecars i en Container App, plus Postgres och Mongo utan volym (seed vid kallstart). Bildfunktionen är en egen Azure Function-app. Contentful ligger utanför Azure.

**Vad som skiljer molnet från lokalt.** `API_UPSTREAM` är `api:4000` i compose och `localhost:4000` i Azure. Hemligheter (`JWT_SECRET`, DB-URL:er, funktionsnyckel) kommer ur Container Apps-secrets, inte ur repot. Staging skalar till noll; första anropet tar ~30 s.

**Besluten bakom.** Hosting: [`docs/decisions/hosting.md`](docs/decisions/hosting.md). Databasdelning: [`docs/decisions/databas.md`](docs/decisions/databas.md). GraphQL/REST: [`docs/decisions/api-stil.md`](docs/decisions/api-stil.md). CMS: [`docs/decisions/cms.md`](docs/decisions/cms.md). Bilder: [`docs/decisions/serverless.md`](docs/decisions/serverless.md). Pipeline: [`docs/pipeline.md`](docs/pipeline.md).

## Branchstrategi

GitHub Flow: `main` är alltid deploybar, feature-branches hålls korta och går
via PR innan de mergas tillbaka. `main` har en aktiv branch-ruleset som
blockerar direktpush, så PR är redan ett tekniskt krav och kräver minst 1
review. Codeowner fil är på plats i `.github/CODEOWNERS`. Just nu kan alla
medlemmar godkänna alla PRs men filen kommer att fyllas på under projektets
gång.

Vi väljer GitHub Flow för enkelhetens skull just nu. Git Flows extra grenar
(develop/release) löser problem vi inte har. Vi är ett litet team som kommer att
committa och deploya ofta och Git Flow är väl lämplig för det. Vi avser dock utforska feature flags och röra oss mot trunk-based som ett lärande inom projektet.

## Working agreement

- **Pushfrekvens**: Minst en gång per arbetsdag / vid slutet av varje arbetspass.
- **Godkänna en PR**: 1 godkännande från en annan utvecklare krävs. När CI-pipelinen landar (väntas nästa vecka) läggs krav på grön pipeline till.
- **Hur vi når varandra**: Discord.
- **När någon fastnar**: Timeboxa ~30 min egen diagnos. Fortfarande fast → sammanställ nuläget till en tydlig kontext + fråga, posta i Discord och tagga @alla.

*Det här avsnittet kommer att uppdateras under projektets gång.*

---

## Kom igång

Målet: från klon till körande app. **Välj A om du bara har Docker.** Välj B om du vill ha hot reload.

### A. Allt i Docker (snabbast för en ny utvecklare)

Kräver bara Docker (eller Podman), inte Node.

```bash
git clone https://github.com/utpost-team/utpost.git
cd utpost
docker compose up --build -d
```

Öppna http://localhost:3001. Health: http://localhost:3001/api/health. GraphiQL: http://localhost:3001/graphql.

Har du Node installerat gör `npm start` samma sak som `docker compose up --build -d` och `npm stop` samma sak som `docker compose down`.

Compose startar `postgres`, `mongo`, `api` och `client`. API:et har ingen egen publicerad port – nginx i klienten proxar `/api` och `/graphql`. Seeden och `migrate:logs` körs av `api/src/boot.js` när databasen är tom (`SEED_ON_START=1`). Datan ligger kvar i volymerna tills du kör `docker compose down -v`. Loggar: `docker compose logs -f`.

### Docker-images och storlek (M4)

Klienten byggs med multi-stage build (`client/Dockerfile`) där steg 1 bygger med Node och steg 2 serverar `dist/` via `nginx:1.27-alpine`:

| Image | Bas / Metod | DISK USAGE | CONTENT SIZE |
| --- | --- | --- | --- |
| `client` (före M4) | `node:22-alpine` + Vite preview + node_modules | ~369 MB (539 MB) | ~131 MB |
| `client` (efter M4) | `nginx:1.27-alpine` multi-stage | **~74 MB** | **21 MB** |

Client-imagen minskade med ~80 % och ligger väl under gränsen på 100 MB.

### B. Databaserna i Docker, appen på din dator

Kräver **Node 22.18 eller senare**. API:et är delvis skrivet i TypeScript och körs
direkt av Node, som tar bort typerna själv (inget byggsteg). CI kör Node 24.

```bash
npm install
npm run db:up      # docker compose up -d postgres mongo
npm run seed
npm run migrate:logs # turloggarna till MongoDB (M5), kör igen efter varje seed
npm run dev
```

`npm run dev` startar databaserna (om de inte redan kör) och sen API:et och
Vue-klienten samtidigt med omladdning vid ändringar. Klienten ligger sen på
http://localhost:3001 och API:et på http://localhost:4000. Var för sig:
`npm run dev:api` och `npm run dev:client`. Stoppa databaserna
med `npm run db:down`.

API:et når databaserna på `localhost:5433` och `localhost:27017`, som är de portar
compose publicerar på värden. Inne i compose (A) heter de i stället `postgres:5432`
och `mongo:27017`.

## Kommandon

Körs från roten. Alla fem körs även i CI (se [`docs/pipeline.md`](docs/pipeline.md)).

| Kommando | Gör |
| --- | --- |
| `npm run lint` | ESLint på `client/` |
| `npm run format:check` | Prettier kollar formateringen i `client/src/` (ändrar inget) |
| `npm run typecheck` | Codegen skriver `client/src/gql/` ur schemat, sen typkontroll: `vue-tsc` i `client/` och `tsc --noEmit` i `api/` |
| `npm test` | Vitest kör testerna i `client/` en gång och avslutar |
| `npm run build` | Vite bygger `client/` till `client/dist` |

Formatera koden lokalt med `npm run format --workspace=client`.

## Struktur

- `api/` – Express + Postgres (Drizzle) + MongoDB (driver). REST under `/api` och GraphQL (graphql-yoga) på `/graphql`, med GraphiQL i webbläsaren på `GET /graphql` i utveckling (`api/src/graphql/`)
- `client/` – Vue 3 + Vue Router + Pinia + Vite (port 3001). Multi-stage build med Nginx serverar statiska filer och proxar `/api` och `/graphql` till `API_UPSTREAM` (`api:4000` i compose).
- `shared/` – `@utpost/shared`, API-kontraktet: typerna för det som går mellan `api/` och `client/`. Ren TypeScript, inget bygge. Ändras ett API-svar ändras typen här i samma PR.

## Mätning före/efter (M5)

### N+1 i GraphQL

Den tyngsta frågan är turlistan med exakt de fält som turlistan i klienten visar (`ToursView`):

```graphql
query Turer {
  tours {
    id
    title
    distanceM
    startedAt
    user { displayName }
    guide { title slug }
    photos { id }
  }
}
```

Mätt före DataLoader, med API:et startat från `main` mot seedad Postgres och frågan skickad med namn.
Siffran kommer ur API-loggen (`graphql Turer: 135 databasfrågor`).

| Fråga   | Databasfrågor före | Efter |
| ------- | ------------------ | ----- |
| `Turer` | 135                | 4     |

135 = 1 (turerna) + 50 (`user`, en per tur) + 34 (`guide`, en per tur som har en guide) + 50 (`photos`, en per tur).
Seeden slumpar om en tur har en guide (ca 75 %), så före-siffran varierar lite mellan databaser – formeln är densamma.

4 = 1 (turerna) + 1 per relation (`user`, `guide`, `photos`), med DataLoader i `api/src/graphql/loaders.js`.
Efter-siffran står i svaret under `extensions.databasfragor` (GraphiQL, nätverksfliken) och i API-loggen
(`graphql Turer: 4 databasfrågor`). Den är densamma oavsett hur många turer som har en guide.

### Integrationstesterna mot API:et

`npm run test:api` kör 6 tester i `api/src/graphql/server.test.js` mot riktiga Postgres och MongoDB
(antal och tid i [`docs/testing.md`](docs/testing.md)). Regressionstestet för N+1 heter
**`Turer kostar en databasfråga per relation, inte per tur`** och kräver exakt `databasfragor === 4`.
Med loadern för `Tour.user` bortkopplad (en fråga per tur igen) blev det rött:

```
AssertionError: expected 53 to be 4
```

53 = 1 (turerna) + 50 (`user`, en per tur) + 1 (`guide`) + 1 (`photos`).

### Migreringen av turloggarna

`npm run migrate:logs` skriver ett dokument per tur i MongoDB med mätpunkterna inbäddade i `logs`,
och räknar efteråt. `Tour.logs` i GraphQL läser sedan Mongo via loadern. Mongo-anropet räknas i
`extensions.databasfragor` precis som en Postgres-fråga (`tours { id logs { recordedAt } }` kostar 2).

Första körningen:

```
Postgres: 200 turer, 5909 mätpunkter i tour_logs
MongoDB:  200 skapade, 0 ersatta, 0 borttagna föräldralösa
Kontroll: dokument 200/200, mätpunkter 5909/5909, stats.points 5909/5909
Verifierat
```

Andra körningen – inget nytt skapas:

```
Postgres: 200 turer, 5909 mätpunkter i tour_logs
MongoDB:  0 skapade, 200 ersatta, 0 borttagna föräldralösa
Kontroll: dokument 200/200, mätpunkter 5909/5909, stats.points 5909/5909
Verifierat
```

### urql och dokumentcachen

Nätverksfliken, med Vue-klienten mot API:et lokalt: första besöket på startsidan ger 1 `POST /graphql`
(`Home`) och första besöket på Turer ger 1 (`Turer`). Går man sedan till startsidan och tillbaka till
Turer blir det **0** nya `POST /graphql` – båda svaren kommer ur urqls `cacheExchange`. API-loggen
visade samma sak: en rad per fråga och sidladdning, ingen när man klickade fram och tillbaka.
En omladdning av sidan tömmer cachen.

### Codegen stoppar ett borttaget fält

Provat på en branch som slängdes efteråt. `displayName` togs bort ur `type User` i
`api/src/graphql/schema.js`, och `npm run typecheck` (som kör codegen först) stannade med:

```
Error 0: Cannot query field "displayName" on type "User".
  at client/src/views/ToursView.vue:9:9
```

Andra brottet i kedjan: `distanceM` togs bort ur frågan `Turer` men inte ur mallen. Då stannar `vue-tsc`:

```
src/views/ToursView.vue(55,34): error TS2339: Property 'distanceM' does not exist on type '{ id: string; title: string; startedAt: string; ... }'.
```

Testdatan i `ToursView.test.ts` är typad efter den genererade `TurerQuery`, så samma ändring gav också
ett fel i testet (`TS2353 … 'distanceM' does not exist`).

### Vyerna via useQuery

| Vy | Fråga | Test |
| --- | --- | --- |
| `HomeView` (startsidan) | `Home` | `HomeView.test.ts`, 2 tester |
| `ToursView` (turlistan) | `Turer` – samma fråga som mäts ovan | `ToursView.test.ts`, 4 tester |

Båda mockar `useQuery` från `@urql/vue`. `npm test`:

```
 Test Files  8 passed (8)
      Tests  19 passed (19)
```

## Konfiguration och hemligheter (M6)

Allt som skiljer en miljö från en annan läses ur miljön när containern startar, inte när imagen byggs – så samma image kör i compose och i Azure. Kontraktet är `.env.example`: varje namn där finns i varje miljö, som variabel eller som secret. Kodens standardvärden (`api/src/config.js`) gäller bara localhost. Det enda som bakas in vid bygget är `GIT_SHA`, eftersom det beskriver imagen och inte miljön.

nginx läser `API_UPSTREAM` via mallen `client/nginx.conf.template`, som nginx-imagen renderar till `conf.d/default.conf` vid start. Den renderade konfigurationen i compose efter `compose down -v && compose up --build` (kört med podman, så containern heter `utpost_client_1`; med Docker är det `docker compose exec client cat …`):

```console
$ podman exec utpost_client_1 cat /etc/nginx/conf.d/default.conf | grep proxy_pass
    proxy_pass http://api:4000;
    proxy_pass http://api:4000;
```

| Miljö | `API_UPSTREAM` | Var det sätts | Varför |
| --- | --- | --- | --- |
| compose | `api:4000` | `compose.yml` (och standardvärdet i `client/Dockerfile`) | api är en egen tjänst, nås via sitt namn i compose-nätverket |
| Azure | `localhost:4000` | `infra/azure/staging.yaml` | api är en sidecar i samma app och delar localhost med client |

Den gamla JWT-hemligheten låg i `api/src/config.js` sedan första commiten. Nu läses `JWT_SECRET` ur miljön, och det gamla värdet finns inte i någon fil på `main`. Kommandot nedan är skrivet `'utpost-super-''secret'` – skalet sätter ihop det till samma sträng – så att README själv inte innehåller värdet:

```console
$ git log --oneline -S 'utpost-super-''secret'
14695f1 docs: keep the old secret string out of README's git log -S example (M6)
d9a686b docs: README evidence for config, secret and staging (M6 step 7) (#80)
7b81540 feat: read JWT_SECRET from the environment, drop the committed secret (M6 step 2)
6d8b04f Initial commit
```

Hemligheten kom in i `6d8b04f` och försvann ur koden i `7b81540`. De två översta commitarna är bara den här README-texten: i `d9a686b` stod kommandot med strängen i klartext, och `14695f1` tog bort den igen.

Värdet är roterat, inte bara flyttat: `JWT_SECRET` skapas med `openssl rand -hex 32` i `infra/azure/skapa-staging.sh` och finns bara som secret (`jwt-secret`) i Container Apps, där variabeln pekar på den med `secretRef`. Det står aldrig i en fil som committas, och GitHub har inga secrets alls (Deploy loggar in med OIDC).

## I molnet (M6)

Staging kör i **Azure Container Apps** som en app med fyra containrar (`infra/azure/staging.yaml`): client (nginx, enda med ingress), api, Postgres och MongoDB. Appen skapades en gång med `infra/azure/skapa-staging.sh` och skalar till noll mellan passen – första anropet väcker den, och databaserna seedas om vid varje kallstart (`SEED_ON_START=1`). Beslutet och alternativen står i `docs/decisions/hosting.md`.

Staging: https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io

`/api/health` i staging, sha lika med `git rev-parse main` (`16b4a4ab98f9ceba68046b98115d2e56acda9fd6`, #79, deployad av pipelinen till revisionen `utpost-team--sha-16b4a4a`):

```console
$ git rev-parse main
16b4a4ab98f9ceba68046b98115d2e56acda9fd6
$ curl -s https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io/api/health
{"ok":true,"version":"1.4.2","sha":"16b4a4ab98f9ceba68046b98115d2e56acda9fd6","postgres":"ok","mongodb":"ok"}
```

Boot-raderna ur API-loggen för samma revision (`az containerapp logs show -n utpost-team -g utpost-andreas-stratmann-rg --container api`): tom databas, seed vid start, sedan lyssnar API:et:

```text
2026-11-03T13:15:28Z boot: väntar på Postgres (1/30): connect ECONNREFUSED 127.0.0.1:5432
2026-11-03T13:15:30Z boot: väntar på Postgres (2/30): connect ECONNREFUSED 127.0.0.1:5432
2026-11-03T13:15:32Z boot: väntar på Postgres (3/30): connect ECONNREFUSED 127.0.0.1:5432
2026-11-03T13:15:34Z boot: tom databas – seedar
2026-11-03T13:15:35Z Seed klar: 12 användare, 40 guider, 200 turer, 5820 loggpunkter.
2026-11-03T13:15:35Z Postgres: 200 turer, 5820 mätpunkter i tour_logs
2026-11-03T13:15:35Z MongoDB:  200 skapade, 0 ersatta, 0 borttagna föräldralösa
2026-11-03T13:15:35Z Kontroll: dokument 200/200, mätpunkter 5820/5820, stats.points 5820/5820
2026-11-03T13:15:35Z Verifierat
2026-11-03T13:15:36Z API lyssnar på http://localhost:4000
```

Postgres-containern startar samtidigt som api, så boot.js väntar in den (tre försök, ~6 s) innan den seedar. Seeden slumpar mätpunkterna, därför skiljer antalet mellan kallstarter.

Varje merge till `main` byter sha i staging (också den här README-ändringen), så kör `curl` ovan och jämför med `git rev-parse main` för att se vilken commit som kör just nu.

## Deploy

Staging skapas en gång med `infra/azure/skapa-staging.sh` (identiteten för pipelinen med `infra/azure/identitet.sh`). Därefter deployar pipelinen vid varje merge till `main`: jobbet *Deploy → Azure staging* loggar in med GitHubs OIDC-token, byter image på `api` och `client` till commitens `sha-<7 tecken>`, väntar tills `/api/health` svarar med samma sha och röktestar `/graphql`. Parallellt deployas bildfunktionen (*Deploy → Azure Functions*). På en PR hoppas båda deployjobben över; de är inte required checks. Tider och länkar: [`docs/pipeline.md`](docs/pipeline.md).

**Så kommer din ändring till molnet:** branch → PR mot `main` → gröna jobb (Quality, Build, Integration, Image, Säkerhet, Prestanda) + en review → merge → push till `main` bygger om, publicerar images och deployar. Hemligheter bor i Azure Container Apps / Function App (skapade av skripten), inte i GitHub Secrets. Kontraktet för variabelnamn: [`.env.example`](.env.example).

**Feature freeze (M12):** efter taggen `M12` går bara rättningar in. Se [`docs/demo.md`](docs/demo.md) och [`docs/known-issues.md`](docs/known-issues.md).
