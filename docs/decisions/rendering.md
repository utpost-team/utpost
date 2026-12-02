# Beslutsdokument: rendering

**Datum:** 2026-12-02
**Beslut:** Guidesidorna ritas i browsern (CSR), som resten av appen. Vi inför inte SSR i dag. I stället har vi gjort CSR-sidorna lätta (`docs/performance.md`), och vi byter när sökmotorerna eller LCP kräver det, se nedan.

## Bakgrund

`curl` mot staging, 2026-12-02: `/guider/sodra-hallstigen-40` svarar `200` med 428 byte HTML, där titeln är `Vite App` och kroppen en tom `<div id="app"></div>`. Inget om guiden finns i svaret förrän JavaScriptet har körts och frågat GraphQL. `/guider/finns-inte` ger samma 428 byte och också `200`, så en sökmotor eller en delad länk ser varken titel, text eller att sidan saknas.

## Alternativ

| | Det vi valde: CSR | Det vi valde bort: SSR för guiderna (Nuxt, `swr: 60`) |
|---|---|---|
| Var sidan ritas, och när | I browsern, efter att bundlen (~60 kB) och GraphQL-svaret har kommit | På en Node-server vid besöket. Svaret återanvänds i 60 s (spikens `routeRules`) |
| Vad som står i HTML:en från servern | Tom `<div id="app">`, titeln `Vite App`. Saknad guide ger `200` | Titel (`<guide> – Utpost`), `<h1>`, text och bild. Saknad guide ger en riktig `404` (`createError` i spiken) |
| När syns en ändring redaktören publicerat | Direkt vid nästa besök. API:ets CMS-cache töms av webhooken (M9) | Efter högst 60 s, eller direkt om webhooken också tömmer Nuxt-cachen |
| Vad det kostar oss | Inget nytt: nginx med statiska filer, som i dag | En Node-server till i Azure, och en andra kodbas för guidesidorna. Spiken frågar redan efter `bodyHtml`, som vårt API inte har haft sedan M9, så de två hade glidit isär direkt |

SSG valde vi också bort: 40 guider går snabbt att bygga, men varje publicering i CMS:et skulle kräva ett nytt bygge och en deploy, och sidorna kan inte bygga utan ett körande API.

## Motivering

Guiderna är redaktionellt innehåll som alla ser likadant, och det är där SSR skulle göra nytta. Men de problem SSR löser är inte våra största i dag. LCP är 1,6–1,8 s på alla tre mätta sidorna i Lighthouses mobilmodell (`docs/performance.md`, *Efter*), under Googles gräns på 2,5 s, efter att vi har gjort bundlen och svaren små. Vi har ingen trafik från sökmotorer att förlora än. Turerna, profilen och uppladdningen är inloggade och personliga, och där ger SSR ingenting. En andra app och en server till för 40 sidor är mer att drifta än vad det ger.

## Vad som hade fått oss att byta

- **Lanseringen i Norge och sökmotorerna.** När guiderna ska hittas via Google, eller delas med förhandsvisning i sociala medier, behövs titel och text i HTML:en, och en riktig `404`. Då flyttar vi guidesidorna (`/guider/**`) till SSR med cache och behåller CSR för resten.
- **En siffra i `docs/performance.md`:** om LCP på en guide går över 2,5 s (gränsen som `warn` i `lighthouserc.json`) och det inte går att lösa med vikten.

## Konsekvenser

- **Staging i Azure:** oförändrat. Client-imagen är nginx med statiska filer, med API:et som sidecar i samma containerapp. Ingen Node-server för rendering.
- **Webhooken från CMS:et (M9):** tömmer API:ets cache, och det räcker, eftersom browsern alltid frågar API:et. Med SSR hade den också behövt tömma renderingscachen.
- **Inloggningen:** oförändrad. Token ligger i browsern och skickas med varje GraphQL-anrop. Med SSR hade servern behövt veta vem som är inloggad, till exempel genom en cookie, för allt utanför de publika guiderna.
- **Det vi lever med:** tom HTML för sökmotorer, `Vite App` som titel och `200` för saknade guider. Det står också under *Det vi lät vara* i `docs/performance.md`.
