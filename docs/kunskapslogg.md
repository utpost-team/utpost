# Kunskapslogg – Andreas Stratmann

_Utpost, Cloud, CI/CD och arbetsmetodik + Avancerad fullstackutveckling, v. 38–51 2026. PR-nummer avser `utpost-team/utpost`._

## Del 1 – Cloud 1–6

| Kursmål | Post i vecka | Var det syns i mitt arbete | Siktar på VG |
|---|---|---|---|
| Cloud 1 – hostinglösningar | 44 | PR #77, #78, #79 · `docs/decisions/hosting.md` | – |
| Cloud 2 – Serverless Framework | 45 | PR #82, #84, #87 · `docs/decisions/serverless.md` | – |
| Cloud 3 – CI/CD-pipeline | 39 | PR #32, #34, #35 (senare #78, #84) · `.github/workflows/ci.yml`, `docs/pipeline.md` | – |
| Cloud 4 – Docker | 41 | PR #58, #60, #62 (senare #89) · `compose.yml`, `api/Dockerfile`, `.dockerignore` | – |
| Cloud 5 – kvalitetssäkring | 40 | PR #50, #51, #34 (ruleset), #89 (Säkerhet) · `docs/pipeline.md` | – |
| Cloud 6 – teststrategier i CI/CD | 40 | PR #54, #55, #56 · `docs/testing.md` | – |

## VG-anmälan

| Kursmål | Examineras i | Underlag hittills | Siktar på VG |
|---|---|---|---|
| Cloud 12 – analysera dokumentation för en stack och driftsätta ny funktionalitet | Teknisk motivering | PR #82, #84 · `infra/azure/skapa-funktion.sh`, `docs/decisions/serverless.md` | Ja |
| Cloud 13 – argumentera för och tillämpa metoder för kvalitetssäkring i CI/CD | Teknisk motivering | PR #50, #89 · `docs/pipeline.md`, `docs/testing.md` | Ja |
| Fullstack 19 – argumentera för val av API, databas och säkerhet | Kunskapsloggen, post v. 49 (del 2) | `docs/decisions/databas.md`, `docs/decisions/api-stil.md`, `docs/security.md` | Ja |
| Fullstack 20 – motivera val för routing, state, struktur, skalbarhet och prestanda | Muntlig presentation | – | Ja |

---

## Vecka 39 – Routing, state och CI
**Kursmål:** Cloud 3 (CI/CD-pipeline)

### Vad jag förstått
Cloud 3: En pipeline är en kedja av automatiska steg som körs på varje push och PR, så att ingen behöver komma ihåg att köra lint, test och bygge själv. CI-delen svarar på frågan om koden går att merga: ett rött jobb stoppar PR:en innan den når `main`. CD-delen tar vid efter merge och lägger ut exakt det som testades. Pipelinen är bara värd något om den faktiskt kan säga nej. Därför la jag in ett test som fallerade med flit och såg att den blev röd. Ordningen spelar också roll: billiga steg först och jobb som inte beror på varandra parallellt, så att man får svar snabbt.

### Var det syns i mitt arbete
Cloud 3: PR #32 (workflowen från CI-labben in i teamrepot), PR #35 (ett test som fallerar med flit, sedan fixat) och PR #34, `docs/pipeline.md` (flödesdiagram, vad varje steg fångar, tidsmätning och ruleset). CD-delen kom i PR #78 (*Deploy → Azure staging*, körs bara vid push till `main` med `needs: [image, integration]`) och PR #84 (*Deploy → Azure Functions*).

### Kvar att förstå
Vilket steg jag skulle ta bort eller flytta först om pipelinen blev för långsam. Särskilt testerna: behöver man alltid köra alla, eller räcker det att köra de tester som rör koden som faktiskt har ändrats?

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 40 – TypeScript och kvalitetssäkring
**Kursmål:** Cloud 5 (kvalitetssäkring) · Cloud 6 (teststrategier i CI/CD)

### Vad jag förstått
Cloud 5: Kvalitetssäkring är flera lager som fångar olika fel. Lint hittar kodfel och format håller stilen enhetlig. Typkontrollen fångar fel mot kontraktet, som `guide.lengthKm` i stället för `length_km`, och det felet släppte både lint, tester och bygget igenom. Granskning och ruleset gör att ingen kan merga ensam eller hoppa över kontrollerna. Säkerhetsskanning lades till i M8: SCA (`npm audit`) hittar kända sårbarheter i beroenden, Trivy hittar dem i imagen och i Dockerfilen, och ZAP (DAST) testar den körande appen utifrån. Inget av de verktygen hittar logiska fel, som en route som saknar behörighetskontroll. Det fångar bara tester och granskning.

Cloud 6: En teststrategi bestämmer vad som testas på vilken nivå, så att varje test fångar något som ingen annan nivå fångar. Vi lät typkontrollen skydda kontraktet mellan API och klient, eftersom ett test där bara hade upprepat typen. Komponenttester ser vyerna som en användare (laddad, tom, fel) och integrationstester kör mot riktiga databaser. Vi satte inget täckningskrav, eftersom ett procentmål belönar tester som rör rader utan att kontrollera något. I stället börjar varje buggfix med ett rött test. I CI blir testerna en grind: de körs på varje PR och krävs av rulesetet.

### Var det syns i mitt arbete
Cloud 5: PR #50 (`typecheck` i Quality-jobbet), PR #51 (ett typfel med flit som visar att CI stoppar det), rulesetet i `docs/pipeline.md` (PR #34, uppdaterat i M5 och M8) och PR #89 (jobbet *Säkerhet*: `npm audit`, Trivy fs och image, ZAP baseline, plus fynden lagade).
Cloud 6: PR #54 (`docs/testing.md`: nivåer, karta över vad som testas var och vad vi medvetet inte testar), PR #55 (Vue Testing Library) och PR #56 (regressionstest för Debt 7, rött före fixen).

### Kvar att förstå
Att få en känsla för vilka tester man skriver först. Typ att en spec bestämmer vilka fall man behöver täcka, och att man sedan bygger på med regressionstester när buggar visar sig.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 41 – NoSQL och containrar
**Kursmål:** Cloud 4 (Docker)

### Vad jag förstått
Cloud 4: En image är ett paket med appen och allt den behöver. En container är den imagen när den körs. Det löser "funkar på min dator", eftersom samma image kör lokalt, i CI och i molnet. Compose beskriver flera containrar som hör ihop. Inne i compose-nätverket heter tjänsterna som sina namn (`postgres:5432`), inte `localhost`, och det var exakt det felet vi hade i #58. Healthchecks och `depends_on` gör att API:et inte startar innan databasen svarar. Allt som skiljer miljöer åt ska läsas ur miljön när containern startar, inte bakas in vid bygget. `.dockerignore` håller `node_modules` och `.env` borta från byggkontexten.

### Var det syns i mitt arbete
Cloud 4: PR #58 (MongoDB i compose), PR #60 (hela stacken i compose, `api/Dockerfile`, fixen där `DATABASE_URL` var hårdkodad), PR #62 (`.dockerignore` och README) och PR #63 (`npm run dev` startar databascontainrarna). Senare PR #89: API-imagen kör som `USER node` och npm är borttaget ur imagen.

### Kvar att förstå
Compose-nätverk och hur containrar kommunicerar med varandra. Också vad sockets egentligen är.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 44 – Hosting och moln
**Kursmål:** Cloud 1 (hostinglösningar)

### Vad jag förstått
Cloud 1: Hosting är en skala av hur mycket man själv ansvarar för. Med en VM (IaaS) sköter man OS, uppdateringar och HTTPS själv. Med en PaaS eller serverless containrar lämnar man en image och plattformen sköter resten. AWS, Azure och Google Cloud har motsvarande tjänster (Fargate, Container Apps, Cloud Run), men de skiljer sig i pris och i om de kan skala till noll. Vi valde Azure Container Apps för att det kör våra images som de är, kostar 0 kr när ingen använder appen och redan fanns i kursens prenumeration. Priset är en kallstart på ca 28 s. Det som låser oss till Azure är några filer och ett jobb, inte imagerna. Staging och produktion är inte samma sak: prod skulle ha managed databaser och minst en replica som alltid är vaken.

### Var det syns i mitt arbete
Cloud 1: PR #77 (staging i Azure Container Apps, `infra/azure/`), PR #78 (Deploy-jobbet med OIDC) och PR #79, `docs/decisions/hosting.md` (vad vi hyr, fem alternativ hos tre leverantörer, staging mot prod, inlåsning).

### Kvar att förstå
Det finns mycket kvar att förstå i den roliga världen av hosting och moln. Mest intressant tycker jag identitet och auth mellan olika tjänster: tokens, OIDC och allt sånt. Också databashosting, och var gränsen går för vad man gör själv och vad en PaaS sköter.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 45 – Serverless
**Kursmål:** Cloud 2 (Serverless Framework)

### Vad jag förstått
Cloud 2: Serverless betyder att man lämnar en funktion i stället för en server. Plattformen startar instanser per anrop, skalar till noll och tar betalt per körning. Priset är kallstarten och en trigger som är knuten till molnet. Serverless Framework är ett CLI där hela tjänsten beskrivs i `serverless.yml` (provider, functions, events) och deployas med `sls deploy`. Det fungerar bara mot AWS Lambda i v4. Azure-pluginet är arkiverat sedan v3, så vi kunde inte använda det och körde Azure Functions med Core Tools och `az` i stället. Det som gav effekt var att flytta bildomskalningen ut ur Node-tråden: health-anropet gick från ≈ 1 s till ≈ 10 ms under last. Själva uppladdningen blev inte snabbare.

### Var det syns i mitt arbete
Cloud 2: PR #82 (funktionen och mätningen före/efter), PR #83 (uppladdningsflödet i klienten), PR #84 (*Deploy → Azure Functions* i `ci.yml`) och PR #87, `docs/decisions/serverless.md` (alternativ, varför inte Serverless Framework, mätning, kallstart, inlåsning). Rådata ligger i `docs/decisions/matningar/serverless.md`.

### Kvar att förstå
Hur man väntar på långkörande funktioner, t.ex. med polling från frontend eller server-sent events.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)
