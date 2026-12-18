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

## Del 2 – Fullstack 1–9

| Kursmål | Post i vecka | Var det syns i mitt arbete | Siktar på VG |
|---|---|---|---|
| Fullstack 1 – NoSQL-databaser och deras användningsområden | 41 | PR #58, #59, #61 · `docs/decisions/databas.md` | – |
| Fullstack 2 – GraphQL och dess användningsområde | 42 | PR #64 · `api/src/graphql/`, `docs/decisions/api-stil.md` | – |
| Fullstack 3 – TypeScript inom fullstackutveckling | 40 | PR #39, #41–#50 · `shared/`, `client/src/api.ts` | – |
| Fullstack 4 – grundläggande tekniker och uppbyggnad i Vue | 38 | PR #29, #31, #33, #76 · `client/src/views/` | – |
| Fullstack 5 – routing och state management i Vue och dess ekosystem | 39 | PR #31, #47, #76, #101 · `client/src/router/index.js` | – |
| Fullstack 6 – rendering och prestanda i Vue | 48 | PR #100–#104 · `docs/performance.md`, `docs/decisions/rendering.md` | – |
| Fullstack 7 – struktur och skalbarhet i moderna JavaScript-ramverk | 48 | PR #101, #105 · `client/src/router/index.js`, `lighthouserc.json` | – |
| Fullstack 8 – OWASP topp 10 inom fullstackutveckling | 46 | PR #75, #88, #89, #92 · `docs/security.md` | – |
| Fullstack 9 – headless CMS och dess integration | 47 | PR #95, #96, #97 · `docs/decisions/cms.md` | – |

## VG-anmälan

Jag har bestämt mig för att avbryta mitt VG-försök pga mitt arbete med FJS26, och det blev för lite tid att förbereda mig för VG-passet. Tabellen står kvar som den var anmäld, med svaret ändrat.

| Kursmål                                                                            | Examineras i   | Underlag                                                                      | Siktar på VG |
| ---------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------- | ------------ |
| Cloud 12 – analysera dokumentation för en stack och driftsätta ny funktionalitet   | VG-pass        | PR #82, #84 · `infra/azure/skapa-funktion.sh`, `docs/decisions/serverless.md` | Nej          |
| Cloud 13 – argumentera för och tillämpa metoder för kvalitetssäkring i CI/CD       | VG-pass        | PR #50, #89 · `docs/pipeline.md`, `docs/testing.md`                           | Nej          |
| Fullstack 19 – argumentera för val av API, databas och säkerhet                    | Kunskapsloggen | `docs/decisions/databas.md`, `docs/decisions/api-stil.md`, `docs/security.md` | Nej          |
| Fullstack 20 – motivera val för routing, state, struktur, skalbarhet och prestanda | VG-pass        | –                                                                             | Nej          |

---

## Vecka 38 – Ramverket och arbetssättet
**Kursmål:** Fullstack 4 (ramverket)

### Vad jag förstått
Fullstack 4: Vi tog över en React-klient och flyttade den till Vue, en vy i taget. Det jag förstått är att ett ramverk ger en modell för hur UI:t hänger ihop med data: man beskriver hur vyn ska se ut för ett visst state, och ramverket uppdaterar DOM:en när datan ändras. I Vue är det single file components med `<script setup>`, `ref` och `computed` för reaktivt state, och props och events mellan komponenter. När jag portade guiderna gjorde vi samma sak som React-sidan, men koden blev kortare eftersom Vue håller reda på beroendena själv. Det svåra var inte syntaxen utan alla lägen en vy har: laddar, tom, fel och data.

### Var det syns i mitt arbete
Fullstack 4: PR #29 (Vue-klienten in i repot som en npm-workspace), PR #31 (guidelistan och guidesidan portade från React, med sökning och felhantering), PR #33 (turerna portade) och PR #76 (profil och turdetalj portade, och den gamla React-klienten `web/` borttagen).

### Kvar att förstå
Hur Vues `ref` skiljer sig från Reacts state i grunden, och vad det betyder för prestandan: Vue spårar beroenden och ritar om det som ändrats, React renderar om komponenten.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 39 – Routing, state och CI
**Kursmål:** Fullstack 5 (routing och state) · Cloud 3 (CI/CD-pipeline)

### Vad jag förstått
Fullstack 5: Routing betyder att URL:en bestämmer vilken vy som visas, utan att sidan laddas om. En route kan ha en parameter, som `/guider/:slug`, och då måste vyn hämta om när parametern ändras, annars står den gamla guiden kvar. Det fick jag lösa i #31. State är data som flera vyer delar, till exempel vem som är inloggad. Den ska ligga på ett ställe (en Pinia-store) i stället för att skickas runt mellan komponenter. När jag gjorde session-storen till TypeScript i #47 blev det tydligt att storen också är ett kontrakt: `login` returnerar en `User` eller kastar, och kompilatorn tvingar resten av koden att hantera båda fallen. Senare gjorde jag routerna lata (#101), så varje vy blir en egen fil som hämtas först när man går dit. Ekosystemet runt Vue delar upp jobbet: vue-router för URL:en, Pinia för delat state och urql för data från servern, som har en egen cache. Därför behöver inte allt hämtat ligga i en store.

Cloud 3: En pipeline är en kedja av automatiska steg som körs på varje push och PR, så att ingen behöver komma ihåg att köra lint, test och bygge själv. CI-delen svarar på frågan om koden går att merga: ett rött jobb stoppar PR:en innan den når `main`. CD-delen tar vid efter merge och lägger ut exakt det som testades. Pipelinen är bara värd något om den faktiskt kan säga nej. Därför la jag in ett test som fallerade med flit och såg att den blev röd. Ordningen spelar också roll: billiga steg först och jobb som inte beror på varandra parallellt, så att man får svar snabbt.

### Var det syns i mitt arbete
Fullstack 5: PR #31 (routerna `/guider` och `/guider/:slug`, som hämtar om när sluggen ändras), PR #47 (session-storen i Pinia som TypeScript), PR #76 (`/turer/:id` och `/profil`) och PR #101 (lata routes i `client/src/router/index.js`).
Cloud 3: PR #32 (workflowen från CI-labben in i teamrepot), PR #35 (ett test som fallerar med flit, sedan fixat) och PR #34, `docs/pipeline.md` (flödesdiagram, vad varje steg fångar, tidsmätning och ruleset). CD-delen kom i PR #78 (*Deploy → Azure staging*, körs bara vid push till `main` med `needs: [image, integration]`) och PR #84 (*Deploy → Azure Functions*).

### Kvar att förstå
Fullstack 5: Var gränsen går mellan klientens state i en store och serverns state i ett bibliotek som TanStack Query eller urql, som cachar, hämtar om och vet när datan är gammal.
Cloud 3: Vilket steg jag skulle ta bort eller flytta först om pipelinen blev för långsam. Särskilt testerna: behöver man alltid köra alla, eller räcker det att köra de tester som rör koden som faktiskt har ändrats?

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 40 – TypeScript och kvalitetssäkring
**Kursmål:** Fullstack 3 (TypeScript) · Cloud 5 (kvalitetssäkring) · Cloud 6 (teststrategier i CI/CD)

### Vad jag förstått
Fullstack 3: TypeScript i en fullstackapp är mest värt vid gränsen mellan API och klient. Vi lade typerna för API:ets svar i ett eget paket, `@utpost/shared`, som både `api/` och `client/` importerar. Då vet klienten exakt vad `/api/guides` svarar, och ett fel fältnamn blir ett kompileringsfel i stället för `undefined` i webbläsaren. Jag lärde mig också att typerna bara är så sanna som man gör dem: API:et skickade egentligen hela användarraden med lösenordshash, men typen tog bara med det vi använde. En union som `LoginResponse | ApiError` tvingar koden att kolla vilket svar den fick innan den läser `token`. Vi konverterade vy för vy, så JavaScript och TypeScript levde sida vid sida ett tag.

Cloud 5: Kvalitetssäkring är flera lager som fångar olika fel. Lint hittar kodfel och format håller stilen enhetlig. Typkontrollen fångar fel mot kontraktet, som `guide.lengthKm` i stället för `length_km`, och det felet släppte både lint, tester och bygget igenom. Granskning och ruleset gör att ingen kan merga ensam eller hoppa över kontrollerna. Säkerhetsskanning lades till i M8: SCA (`npm audit`) hittar kända sårbarheter i beroenden, Trivy hittar dem i imagen och i Dockerfilen, och ZAP (DAST) testar den körande appen utifrån. Inget av de verktygen hittar logiska fel, som en route som saknar behörighetskontroll. Det fångar bara tester och granskning.

Cloud 6: En teststrategi bestämmer vad som testas på vilken nivå, så att varje test fångar något som ingen annan nivå fångar. Vi lät typkontrollen skydda kontraktet mellan API och klient, eftersom ett test där bara hade upprepat typen. Komponenttester ser vyerna som en användare (laddad, tom, fel) och integrationstester kör mot riktiga databaser. Vi satte inget täckningskrav, eftersom ett procentmål belönar tester som rör rader utan att kontrollera något. I stället börjar varje buggfix med ett rött test. I CI blir testerna en grind: de körs på varje PR och krävs av rulesetet.

### Var det syns i mitt arbete
Fullstack 3: PR #39 och #41 (paketet `@utpost/shared` med API-kontraktet), PR #42 (den generiska hjälparen `get<T>` i `client/src/api.ts`), PR #43, #44, #46 och #48 (vyerna till TypeScript), PR #47 (session-storen, där `'error' in data` krävs innan `data.token`) och PR #49 (guide-routen i API:et till TypeScript).
Cloud 5: PR #50 (`typecheck` i Quality-jobbet), PR #51 (ett typfel med flit som visar att CI stoppar det), rulesetet i `docs/pipeline.md` (PR #34, uppdaterat i M5 och M8) och PR #89 (jobbet *Säkerhet*: `npm audit`, Trivy fs och image, ZAP baseline, plus fynden lagade).
Cloud 6: PR #54 (`docs/testing.md`: nivåer, karta över vad som testas var och vad vi medvetet inte testar), PR #55 (Vue Testing Library) och PR #56 (regressionstest för Debt 7, rött före fixen).

### Kvar att förstå
Fullstack 3: Jag har använt generics till ett eget Result-mönster (railway-style) och ett eget säkert fetch-bibliotek. Nu vill jag lära mig fler allmänna mönster för att typa saker, så att typerna följer med i stället för att jag skriver dem för hand.
Cloud 5 och 6: Att få en känsla för vilka tester man skriver först. Typ att en spec bestämmer vilka fall man behöver täcka, och att man sedan bygger på med regressionstester när buggar visar sig.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 41 – NoSQL och containrar
**Kursmål:** Fullstack 1 (NoSQL) · Cloud 4 (Docker)

### Vad jag förstått
Fullstack 1: Före kursen trodde jag att NoSQL mest var "SQL utan schema". Det jag förstått nu är att en dokumentdatabas som MongoDB lagrar det som läses tillsammans på samma ställe. En tur med sina tusentals GPS-punkter blir ett dokument, så turen hämtas i en läsning i stället för en join mot `tour_logs`. Priset är det relationella: inga foreign keys, ingen transaktion mellan databaserna och en gräns på 16 MB per dokument. Därför stannade användare och guider i Postgres, där vi filtrerar och joinar. Beslutet byggde vi på mätningar av hur många frågor turlistan gjorde, inte på vad som lät modernast.

Cloud 4: En image är ett paket med appen och allt den behöver. En container är den imagen när den körs. Det löser "funkar på min dator", eftersom samma image kör lokalt, i CI och i molnet. Compose beskriver flera containrar som hör ihop. Inne i compose-nätverket heter tjänsterna som sina namn (`postgres:5432`), inte `localhost`, och det var exakt det felet vi hade i #58. Healthchecks och `depends_on` gör att API:et inte startar innan databasen svarar. Allt som skiljer miljöer åt ska läsas ur miljön när containern startar, inte bakas in vid bygget. `.dockerignore` håller `node_modules` och `.env` borta från byggkontexten.

### Var det syns i mitt arbete
Fullstack 1: PR #58 (MongoDB i compose), PR #59 (beslutsdokumentet med mätningarna från `scripts/measure-tours.sh` och researchen i `docs/databas/`) och PR #61 (`docs/decisions/databas.md` färdigt). Själva migreringen till Mongo gjorde Miran i M5 (#68).
Cloud 4: PR #58 (MongoDB i compose), PR #60 (hela stacken i compose, `api/Dockerfile`, fixen där `DATABASE_URL` var hårdkodad), PR #62 (`.dockerignore` och README) och PR #63 (`npm run dev` startar databascontainrarna). Senare PR #89: API-imagen kör som `USER node` och npm är borttaget ur imagen.

### Kvar att förstå
Fullstack 1: När en dokumentmodell faktiskt slår en `jsonb`-kolumn i Postgres. Och hur man håller två databaser i synk: något som motsvarar `ON DELETE CASCADE` i Postgres, men över båda databaserna, så att turerna i Mongo försvinner när en användare tas bort.
Cloud 4: Compose-nätverk och hur containrar kommunicerar med varandra. Också vad sockets egentligen är.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 42 – GraphQL
**Kursmål:** Fullstack 2 (GraphQL)

### Vad jag förstått
Fullstack 2: I REST bestämmer servern vad varje endpoint svarar. I GraphQL beskriver klienten vilka fält den vill ha, och servern svarar med exakt det. Schemat är kontraktet: typer, queries och mutations. Varje fält har en resolver som hämtar datan, och det är där N+1 uppstår: en extra databasfråga per tur för `user` och `guide`. Vi mätte det till 135 frågor för turlistan, och det löstes i M5 med DataLoader. Vi behöll REST för inloggning, health och uppladdning, eftersom de passar bättre som vanliga HTTP-anrop. En sak som överraskade mig är att GraphQL svarar 200 även när något gått fel, så klienten måste läsa `errors` i svaret.

### Var det syns i mitt arbete
Fullstack 2: PR #64 (GraphQL med graphql-yoga på `/graphql`: schemat i `api/src/graphql/schema.js`, resolvers som översätter snake_case till camelCase, `createTour` som tar användaren ur token, och en plugin som loggar antalet databasfrågor per operation). `docs/decisions/api-stil.md`: startsidan gick från 5 REST-anrop till 1, och turlistan från 280 kB till 7 kB.

### Kvar att förstå
När GraphQL faktiskt är värt det. Jag har känslan att ett väldefinierat REST-API räcker i många fall, och jag gillar idén med sammansatta feature-endpoints i REST som levererar precis det en vy behöver.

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

---

## Vecka 46 – OWASP
**Kursmål:** Fullstack 8 (OWASP)

### Vad jag förstått
Fullstack 8: OWASP Top 10 är en lista över de vanligaste sätten webbappar blir angripna på. Det jag tar med mig är att de flesta hålen inte är avancerade. Hos oss tog `PUT /api/guides/:id` emot vad som helst från vem som helst, och API:et svarade `Access-Control-Allow-Origin: *` till alla sajter. Behörighet måste kontrolleras i API:et, inte i klienten, för en route kan anropas direkt med `curl`. Jag skrev testerna först, såg dem bli röda och lagade sedan: 401 utan token, 403 för fel roll och 400 med validering. Hemligheter hör inte hemma i koden, och en hemlighet som har legat i git måste roteras, inte bara tas bort. Verktyg som Trivy och ZAP hittar kända sårbarheter och felkonfigurationer, men de såg aldrig att routen saknade behörighetskontroll. Det fångade bara testerna.

### Var det syns i mitt arbete
Fullstack 8: PR #75 (JWT-hemligheten ur koden och roterad), PR #88 (`PUT /api/guides/:id` kräver rollen editor och validerad body, `cors()` borttaget, testerna röda i en egen commit före fixen), PR #89 (jobbet *Säkerhet*: `npm audit`, Trivy och ZAP, plus fynden lagade) och PR #92 (`docs/security.md`, punkt för punkt med länkar till röda och gröna körningar).

### Kvar att förstå
Rate limiting, och framför allt att logga misslyckade inloggningar och 401/403 så att man faktiskt märker när något misstänkt händer mot endpoints. Det saknas hos oss i dag (A09 i `docs/security.md`).

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 47 – Headless CMS
**Kursmål:** Fullstack 9 (headless CMS)

### Vad jag förstått
Fullstack 9: Ett headless CMS är ett ställe där redaktörer skriver innehåll, men utan något eget utseende. Det levererar innehållet som data via ett API, och vår app bestämmer hur det visas. Det skiljer innehåll från kod: en redaktör kan ändra en guide utan att någon utvecklare gör en deploy. Jag flyttade de 40 guiderna från `body_html` i Postgres till Contentful. Det svåraste var att göra skriptet säkert att köra om: varje guide har ett fast id, så en ny körning uppdaterar i stället för att skapa dubbletter. Rich text kommer som en struktur av block och inte som HTML, så guidesidan kan rita den med komponenter utan `v-html`. Det stängde en XSS-skuld. Priset är ett beroende av en extern tjänst, med gränser för antal anrop och data som ligger i USA.

### Var det syns i mitt arbete
Fullstack 9: PR #95 (migreringsskriptet `npm run cms:migrate-guides`: 80 anrop första gången och 5 vid en omkörning utan ändringar, väntar och försöker igen vid 429), PR #96 (guidesidan ur CMS:et, där rich text ritas av `RichBlocks.vue` utan `v-html`) och PR #97 (`docs/decisions/cms.md`: Contentful mot markdown i repot, vad det kostar och vad som hade fått oss att byta).

### Kvar att förstå
Ärligt talat har jag svårt att bli intresserad av CMS:er. Jag skulle hellre försöka bygga en enkel egen version för att förstå vad som faktiskt ingår: innehållsmodell, utkast och publicering, API och webhooks.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)

---

## Vecka 48 – Rendering, prestanda och struktur
**Kursmål:** Fullstack 6 (rendering och prestanda) · Fullstack 7 (struktur och skalbarhet)

### Vad jag förstått
Fullstack 6: Var sidan ritas avgör vad användaren och sökmotorn ser först. Vår app ritas i webbläsaren (CSR): servern skickar en tom `<div id="app">` med titeln `Vite App`, och inget syns förrän JavaScriptet och GraphQL-svaret har kommit. SSR ritar sidan på servern och skickar färdig HTML, men kräver en server till. Vi valde att behålla CSR och göra den lätt i stället. Prestanda handlar om att mäta först och sedan ändra en sak i taget. Den största vinsten var inte smart kod utan gzip: JavaScriptet gick från 147 till 60 kB. LCP hamnade på 1,6–1,8 s, under Googles gräns på 2,5 s.

Fullstack 7: Struktur handlar om hur koden delas upp så att appen kan växa utan att bli långsammare. Med lata routes bygger Vite en fil per vy, så startsidan laddar inte profilen eller inloggningen. En budget i pipelinen gör att appen inte kan växa förbi en viss vikt utan att någon märker det: en PR som lägger till ett tungt bibliotek blir röd.

### Var det syns i mitt arbete
Fullstack 6: PR #100 och #102 (gzip i nginx, även för GraphQL-svaren), PR #103 (startsidan frågar efter `guideCount` i stället för alla 40 guider, svaret −70 %), PR #104 (bilderna som WebP med `srcset`, guidesidans bilder från 1 099 kB till 5 kB) och PR #105 (`docs/performance.md` och `docs/decisions/rendering.md`).
Fullstack 7: PR #101 (lata routes, en chunk per vy, i `client/src/router/index.js`) och PR #105 (budgeten i `lighthouserc.json`: max 85 kB totalt och 66 kB JavaScript).

### Kvar att förstå
Fullstack 6: Hydrering. Jag har jobbat lite med Astro och vill förstå mönstret bättre: vad som händer när serverns HTML blir interaktiv, och när det räcker med enstaka öar i stället för att hydrera hela sidan.
Fullstack 7: Större komponentträd och vyer. Särskilt mönstret med dumma komponenter och vyer som dataleverantörer, där routen ger state som rinner genom vyn ner i komponentträdet. Också hur man synkar ändringar live mellan enheter, t.ex. delade inställningar, och hur man delar ett komponentbibliotek mellan mobil och webb.

### Siktar på VG
– (VG gäller inte det här målet. Se VG-anmälan överst.)
