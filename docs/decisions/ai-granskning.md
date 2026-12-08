# Beslutsdokument: AI-granskningen i pipelinen

**Datum:** 2026-12-08
**Beslut:** Jobbet `AI-granskning (förslag)` i `.github/workflows/ai-review.yml` körs som ett rådgivande förslag utanför branch protection. Det får endast läsa diffen och posta en PR-kommentar; det får aldrig göra en PR röd, stoppa en merge, godkänna en PR eller ändra kod.

## Bakgrund

I dag granskar en människa logik, arkitektur, tillgänglighet, produktkrav och teknisk skuld i PR:ar. Pipelinen fångar redan deterministiska fel i `ci.yml` genom `Quality` (ESLint, Prettier, `vue-tsc`/`tsc`, Vitest), `Build`, `Integration` (API mot Postgres och MongoDB), `Säkerhet` (`npm audit`, Trivy, ZAP) och `Prestanda` (Lighthouse-budget).

## Alternativ

| | Det vi valde: Förslag utanför branch protection | Det vi valde bort: Tvingande kontroll som kan stoppa en merge |
|---|---|---|
| Vad steget får göra (kommentera, stoppa en merge, ändra kod) | Läsa diffen och posta en kommentar (`contents: read`, `pull-requests: write`). Avslutar alltid med 0. | Kommentera och göra jobbet rött så att branch protection blockerar merge till `main`. |
| Vad som händer när modellen har fel | En människa bedömer kommentaren och går vidare utan att blockeras (och svarar vid behov med varför). | En falsk anmärkning stoppar en giltig PR tills någon kringgår skyddet eller ändrar kod i onödan. |
| Vad som händer när tjänsten ligger nere eller nyckeln tar slut | Skriptet loggar ett kort meddelande i kommentaren och avslutar med 0; leveransflödet fortsätter som vanligt. | Hela teamets leverans till `main` stannar tills Anthropic är uppe eller nyckeln bytts ut. |
| Vad det kostar oss (pengar, väntetid, uppmärksamhet) | ~45–55 öre och ~30 s per kod-PR (0 kr på text-PR:ar), plus 1–2 minuters mänsklig läsning. | Samma API-kostnad, plus extra omkörningar och förlorad tid varje gång modellen har fel eller saknar kontext. |

## Motivering

Vår egen utvärdering i `docs/ai-in-pipeline.md` (7 punkter på PR #107 och #108) visar **4 träffar (57 %)**, **1 miss (14 %)** och **2 oavgjorda (29 %)**. Träffarna var värdefulla — modellen fångade bland annat tappat tangentbordsfokus i `TourSearchFilter.vue` och en vilseledande `(0)`-rubrik i `ProfileView.vue` — men på 3 av 7 punkter hade den antingen fel i sak (påstod att `tours` saknade tak eftersom `api/src/graphql/schema.js` låg utanför diffen) eller saknade kontext om `urql.ts` och våra MVP-prioriteringar. En granskare med över 40 % missar/oavgjorda är för opålitlig för att stoppa merges, men väl värd ~50 öre per kod-PR som ett snabbt andra par ögon.

## Vad som hade fått oss att byta

- **Mätt träffsäkerhet över tid:** om utvärderingen på minst 20 riktiga PR:ar visar ≥95 % träffsäkerhet och nära noll falsklarm på en avgränsad felkategori — i första hand för att då skriva en deterministisk lint- eller testregel för samma fel, i andra hand som en smal tvingande kontroll.
- **Upprepad produktionsincident:** om kritiska säkerhets- eller behörighetsmissar som AI-granskningen faktiskt pekade ut ändå slinker igenom mänsklig granskning flera gånger — då skärper vi granskningsrutinen och kan överväga en spärr för kritiska fynd med tydlig manuell override.

## Konsekvenser

- **Vem som läser kommentaren:** PR-författaren och den mänskliga granskaren läser AI-kommentaren *efter* egen genomläsning av diffen.
- **Vad människan måste göra själv:** allt som kräver helhetsbild utanför diffen — databasschema, GraphQL-gränser, befintlig skuld i `docs/debt.md`, säkerhetskrav, arkitekturval och det slutgiltiga merge-beslutet.
