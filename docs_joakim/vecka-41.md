# Vecka 41 – NoSQL och containrar

**Kursmål:** Fullstack 1 (NoSQL) · Cloud 4 (Docker)

## Vad jag förstått

**Fullstack 1 (NoSQL):** En dokumentdatabas som MongoDB lagrar data som nästlade dokument utan tvingande tabellschema, vilket gör det naturligt att bädda in data som alltid hör ihop och läses i ett svep, som t.ex. mätpunkterna i en turlogg. NoSQL:s dokumentdata passar bra till turloggar medan användare och guider hör hemma i Postgres strikta relationer och integritet. Samtidigt måste man fortfarande tänka på datamodellering, som val mellan inbäddning och referens, 16 MB-gränsen och att bara indexera fält man faktiskt söker på.

**Cloud 4 (Docker):** Med Docker och Docker Compose paketerar vi hela Utpost (API, klient, Postgres och MongoDB) så att systemet startar likadant på allas datorer med ett enda `docker compose up`, i stället för manuella installationssteg i README:n. Containrarna pratar med varandra över Compose-nätverket via tjänstnamn (`postgres:5432`), medan browsern på värddatorn behöver publicerade portar (`localhost:4000`). Jag har också sett hur viktig detaljnivån i Dockerfilen är: lager-cachning (kopiera `package*.json` och kör `npm ci` före källkoden), `.dockerignore` så inte `node_modules` och `.env` slinker med, och `healthcheck` + `service_healthy` så API:et inte kraschar innan databasen är redo.

## Var det syns i mitt arbete

**Fullstack 1:** I M3 lade teamet till MongoDB i `docker-compose.yml` i [PR #58 (`M3 mongodb compose`)](https://github.com/utpost-team/utpost/pull/58) ([körning #63](https://github.com/utpost-team/utpost/actions/runs/37755305410)) och dokumenterade valet mellan Postgres och MongoDB i `docs/decisions/databas.md` i [PR #59](https://github.com/utpost-team/utpost/pull/59) och [PR #61](https://github.com/utpost-team/utpost/pull/61).

**Cloud 4:** Fullstack-upplägget med Dockerfiles och `docker-compose.yml` sattes upp i [PR #60 (`M3 compose full stack`)](https://github.com/utpost-team/utpost/pull/60) ([körning #67](https://github.com/utpost-team/utpost/actions/runs/38370683629)) och `.dockerignore` + README i [PR #62](https://github.com/utpost-team/utpost/pull/62) ([körning #71](https://github.com/utpost-team/utpost/actions/runs/38373126763)). I direkt anslutning byggde teamet vidare på Docker-upplägget i [PR #65 (`Feat/m4 graphql docker`)](https://github.com/utpost-team/utpost/pull/65) ([körning #77](https://github.com/utpost-team/utpost/actions/runs/39556218575)).

## Kvar att förstå

En rad. Tas upp på onsdagens checkpoint.

## Siktar på VG

Nej. (Gäller bara Cloud 12–13 och Fullstack 19–20.)
