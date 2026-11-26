# Mall för kunskapslogg

## Vecka 42 – GarphQL och images i pipelinen

**Kursmål:** Fullstack 2 (GraphQL) · Cloud 3 (CI/CD pipeline)

### Vad jag förstått

Fullstack 2: GraphQL löser över- och underhämtning genom att klienten själv ber om exakt de fält en vy behöver i ett enda POST-anrop till /graphql, i stället för att göra flera REST-anrop och kasta större delan av svaren. Schemat agerar kontrakt med nullability-regler (! och [Photo!]!) och styr vad som går att fråga efter, så känsliga fält som password_hash aldrig exponeras.

Cloud 4: Med en multi-stage-Dockerfile bygger vi klienten i ett Node-steg och kopierar bara dist/ till en liten Nginx-image, så Node och node_modules inte följer med i produktion. Nginx hanterar SPA-routing (så sidomladdning inte ger 404) och agerar reverse proxy till <http://api:4000>, så API:et inte behöver någon publik port. I CI testar jobbet Image bygget på varje PR, men publicerar bara taggade images (sha + latest) till GHCR från main när quality och build är gröna.

### Var det syns i mitt arbete

**Fullstack 2:** I [PR #65 (`Feat/m4 graphql docker`)](https://github.com/utpost-team/utpost/pull/65) ([körning #77](https://github.com/utpost-team/utpost/actions/runs/39556218575)) kopplade vi om `HomeView.vue` från 5 REST-anrop till en enda GraphQL-fråga (`query Home`) via `client/src/graphql.ts`, vilket minskade startsidans payload med ca 82 % (~31 kB → ~5,6 kB) och dokumenterades i `docs/decisions/api-stil.md`.

**Cloud 3** I samma [PR #65](https://github.com/utpost-team/utpost/pull/65) gjorde vi om `client/Dockerfile` till multi-stage (krympte imagen till 73,8 MB), lade till `client/nginx.conf` med reverse proxy så API:ets port `4000` kunde tas bort ur `compose.yml`, och byggde `Image`-jobbet i `.github/workflows/ci.yml` som publicerar till GHCR från `main`.

### Kvar att förstå

En rad. Tas upp på onsdagens checkpoint.

### Siktar på VG

Nej. (Gäller bara Cloud 12–13 och Fullstack 19–20.)
