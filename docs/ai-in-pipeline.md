# AI i flödet

## Vad vi kopplade in

Vi har lagt in workflowen `.github/workflows/ai-review.yml` (jobbet **AI-granskning (förslag)**), som kör `scripts/ai-review.mjs` med Claude (`claude-opus-5-5`, `effort: medium`) via `@anthropic-ai/sdk@1.12.0` på varje pull request mot `main` (`opened` och `synchronize`, ej forkar). Steget får endast se diffen under `client/src/`, `api/src/`, `shared/src/` och `functions/src/` (utan genererade typer i `client/src/gql/`), med tak på 1 500 rader och 60 000 tecken. Det har läsrättighet på koden (`contents: read`) och skrivrättighet på PR-kommentarer (`pull-requests: write`), avslutar alltid med exit-kod 0 (`continue-on-error: true`) och ingår inte i branch protection — det kan alltså bara kommentera, aldrig stoppa en merge eller ändra kod.

Enligt raden `Tokens:` i jobbets loggar (pris i `scripts/lib/claude.mjs`: 4 USD per miljon in-tokens och 20 USD per miljon ut-tokens inkl. tänkande) kostade våra fyra kodgranskningar mellan **0,041 och 0,054 USD** (~45–55 öre) per körning och tog ca 30 sekunder:

- **PR #107 (körning 1, 366 rader):** `5783 in, 1522 ut` (~0,054 USD)
- **PR #107 (körning 2, 376 rader):** `5884 in, 1108 ut` (~0,046 USD)
- **PR #108 (körning 1, 125 rader):** `3049 in, 1475 ut` (~0,042 USD)
- **PR #108 (körning 2, 239 rader):** `4952 in, 1052 ut` (~0,041 USD)

På PR:ar som bara ändrar text/dokumentation (som PR #106) blir diffen under kodmapparna 0 rader, så steget hoppar över API-anropet helt och kostar 0 kr.

## Vad vi skickar, och till vem

När steget körs lämnar enbart den filtrerade koddiffen (från `client/src/`, `api/src/`, `shared/src/` och `functions/src/`, exklusive `client/src/gql/`) samt systemprompten i `scripts/ai-review.mjs` repot. Inga `.env`-filer, hemligheter, lockfiler, databasinnehåll eller PR:ar från forkar skickas. Datan skickas till **Anthropic** via deras Messages API med API-nyckeln i GitHub Actions-secreten `ANTHROPIC_API_KEY`.

Enligt Anthropics egen dokumentation (läst **2026-12-08**):

- **Lagring och gallring:** Via standard-API:et raderas indata och svar automatiskt från Anthropics backend-system inom **30 dagar** (undantag vid misstänkt brott mot användarvillkoren, då indata/svar kan sparas upp till 2 år och klassificeringspoäng upp till 7 år, eller vid lagkrav; Zero Data Retention finns som separat avtal). Källa: [Anthropic Privacy Center – How long do you store my data?](https://privacy.claude.com/en/articles/10023548-how-long-do-you-store-my-data).
- **Modellträning:** Data som skickas via Anthropics kommersiella API används **inte** för att träna Anthropics modeller som standard (kräver aktiv opt-in). Källa: [Anthropic Commercial Terms of Service](https://www.anthropic.com/legal/commercial-terms).

## Utvärderingen

| PR | Punkten i några ord | Träff / miss / oavgjord | Varför | Vad vi gjorde |
|---|---|---|---|---|
| [#107](https://github.com/utpost-team/utpost/pull/107) | `Rensa filter`-knapp med `v-if` försvinner vid klick och tappar fokus till `body` | Träff | Rätt och viktigt för tangentbords- och skärmläsaranvändare. | Behöll knappen i DOM:en med `:disabled="!hasActiveFilters"` och flyttade fokus till sökfältet i `resetFilters()` (`f41cf89`). |
| [#107](https://github.com/utpost-team/utpost/pull/107) | Dubbla `Rensa filter`-knappar i tomt läge | Träff | Stämde (testet fick välja sista knappen i en lista) och skapade onödig dubblett i skärmläsare. | Tog bort dubbletten i `.empty-filter` så bara en knapp finns kvar (`f41cf89`). |
| [#108](https://github.com/utpost-team/utpost/pull/108) (körning 1) | Påstod att `tours` hämtar alla turer "utan tak" och föreslog filtrering i API:et | Miss | Fel i sakdiagnosen: modellen såg inte `api/src/graphql/schema.js` och `resolvers.js` utanför diffen, där `tours` redan hade `limit: Int = 50` (max 200). Följdproblemet (klientfiltrering, skuld 20) stämde däremot. | Införde `Query.myTours` i API:et med inloggningskontroll och tak samt uppdaterade `ProfileView.vue` (`de2b130`), vilket löste skuld 20. |
| [#108](https://github.com/utpost-team/utpost/pull/108) (körning 1) | Rubriken `Mina turer (0)` syntes under laddning och vid fel | Träff | Vilseledande att visa `(0)` innan datan har kommit eller när hämtningen misslyckats. | Visar bara `(N)` i rubriken när `data && !error` (`de2b130`). |
| [#108](https://github.com/utpost-team/utpost/pull/108) (körning 1) | `fetching \|\| !data` får listan att blinka till `Laddar…` vid `reexecuteQuery`/`cache-and-network` | Oavgjord | Modellen kunde inte se i diffen att `client/src/urql.ts` kör `cache-first` och att samma mönster används i övriga vyer; ändringen blev dock relevant när vi bytte till `network-only`. | Bytte till `!data` tillsammans med `requestPolicy: 'network-only'` (`de2b130`). |
| [#108](https://github.com/utpost-team/utpost/pull/108) (körning 2) | `myTours` standardtak 50 kan ge för låg `Total sträcka` om en användare har >50 turer | Oavgjord | Tekniskt sant, men ett produkt- och omfattningsbeslut för Utposts MVP som modellen inte kan avgöra. | Lät taket ligga kvar som känt beteende; bygger separat aggregeringsfält först om behovet uppstår. |
| [#108](https://github.com/utpost-team/utpost/pull/108) (körning 2) | Dubbel `renderWithRouter` i refetch-testet i `ProfileView.test.ts` | Träff | Helt rätt — andra renderingen monterade en ny instans i stället för att uppdatera samma ref. | Noterat till nästa teststädning; produktionskoden påverkades inte. |

Totalt på 7 punkter över två riktiga PR:ar: **4 träffar (57 %)**, **1 miss (14 %)** och **2 oavgjorda (29 %)**.

## Våra regler

- **Läs diffen själv först.** Granskaren bildar sig en egen uppfattning om PR:en innan AI-kommentaren läses, så vi granskar koden och inte modellens checklista.
- **Människan avgör och dokumenterar oenighet.** PR-författaren eller den mänskliga granskaren tar ställning till varje punkt; håller vi inte med svarar vi kort på kommentaren med varför eller låter den vara — vi ändrar aldrig kod blint.
- **Modellen får aldrig avgöra merge, säkerhet eller arkitektur.** Jobbet ligger aldrig i branch protection, och säkerhets-, behörighets- och skuldbeslut (som `docs/debt.md`) bedöms alltid av en människa med full repokontext.
- **Begränsat underlag.** Vi skickar aldrig hemligheter, `.env`, genererade filer eller diffar över 1 500 rader till modellen; större PR:ar delas upp.

## Den genererade komponenten

| | |
|---|---|
| Prompten | *"Skriv en Vue-komponent TourSearchFilter.vue för friluftsappen Utpost som låter användaren söka på turer (namn eller användare), filtrera på minsta längd i km och filtrera fram turer som har bilder, samt visar träffarna."* (Modellen fick inte se något av repot — bara prompten.) |
| Commiten med den genererade koden, orörd | [`94809be`](https://github.com/utpost-team/utpost/commit/94809befc25153781045db7dc93ce0d0db360f82) (`feat: orörd AI-genererad TourSearchFilter.vue (M11 steg 4)`) |
| PR:en med anpassningarna | [PR #107](https://github.com/utpost-team/utpost/pull/107) (anpassningscommits `299ff9d`, `67822e9`, `aa36d0d` samt `f41cf89` efter AI-granskningen) |
| Det vi ändrade, och varför (tre saker räcker) | 1. **Datan & säkerheten (`299ff9d`):** Bytte från gissade fältnamn och enheter till `TurerQuery['tours'][number]` (`title`, `user.displayName`, `guide?.title`, `distanceM` omräknat meter → km med `formatKm`, `photos.length`), tog bort gissad `<img :src>` och bytte `<button @click="emit('select')">` mot `<RouterLink :to="/turer/:id">`, samt kopplade in komponenten i `ToursView.vue`.<br>2. **Formen (`67822e9`):** Bytte otypad `<script setup>` och ~240 rader hårdkodad ljus-läges-CSS/kortlista mot `<script setup lang="ts">`, Utposts delade CSS-tokens i `client/src/assets/main.css` (så dark mode fungerar) och den semantiska tabellstrukturen i `ToursView.vue`.<br>3. **Tillstånden & tangentbordet (`aa36d0d`, `f41cf89`):** Lade till `<fieldset>`/`<legend>`, kopplade `<label for="...">`, `role="status"`/`aria-live="polite"`, tomt filterläge utan tom tabell, en enda `Rensa filter`-knapp (`:disabled="!hasActiveFilters"`) med fokusflytt till sökfältet vid återställning, samt 5 enhetstester i `TourSearchFilter.test.ts`. |
| Det modellen gissade som inte stämde med vårt repo | Gissade `distanceKm`/`lengthKm`/`distance` i km i stället för `distanceM` i meter (längdfiltret hade alltid räknat med 0), `user.name`/`username`/`author` i stället för `user.displayName`, `images`/`imageUrl`/`hasImages` och riktiga bild-URL:er i stället för `photos { id }`, ett påhittat `tour.description`-fält (saknade `guide.title`), `<button>` med blockelement för navigering i stället för `<RouterLink>`, otypad JavaScript samt hårdkodade ljusa färger som bröt appens dark mode. |
