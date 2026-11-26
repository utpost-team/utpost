# Vecka 40 – TypeScript genom stacken och kvalitetssäkring

**Kursmål:** Fullstack 3 (TypeScript) · Cloud 5, 6 (kvalitetssäkring, teststrategi)

## Vad jag förstått

**Fullstack 3 (TypeScript):** TypeScript fångar fel medan man skriver kod i stället för att de dyker upp som en överraskning i browsern. Med ett delat kontrakt i `shared/` vet både API:et och klienten exakt hur datan ser ut, och en ändring i backend märks direkt i frontend. Samtidigt gäller typerna bara innan körning – varken Node 22:s *type stripping* eller Vite (`npm run build`) stoppar typfel själva, och TypeScript kan inte garantera vad som faktiskt kommer över nätverket i runtime. Därför måste `tsc --noEmit` / `vue-tsc` ligga som en egen spärr i CI.

**Cloud 5, 6 (Kvalitetssäkring och teststrategi):** Kvalitetssäkring fungerar som flera lager av skyddsnät som fångar olika saker i olika skeden, från sekunder i editorn (linter, formatterare, typer) via pre-commit och CI-tester till kodgranskning av kollega. Testpyramiden visar varför de flesta testerna ska vara snabba enhetstester i botten: framför allt för felsökbarheten, så att en röd pipeline pekar ut exakt var felet ligger.

## Var det syns i mitt arbete

**Fullstack 3:** I [PR #57 (M2 12 tests)](https://github.com/utpost-team/utpost/pull/57) skrev vi typade mock-fabriker (`makeGuide`, `makeUser`, `makeTour`) i `client/src/test-utils.ts` mot det delade kontraktet i `@utpost/shared`, samt `elevationGain()` i `client/src/lib/elevation.ts` som hanterar `number | null` säkert. I teamets CI-körning [#47 (`m2-deliberate-type-error`)](https://github.com/utpost-team/utpost/actions/runs/37462148138) syns också tydligt att `Build` gick igenom grönt medan `Quality` stoppade PR:en i `npm run typecheck` på stavfelet `lengthKm` i stället för `length_km`.

**Cloud 5, 6:** I [PR #57](https://github.com/utpost-team/utpost/pull/57) la vi till M2-testsviten (17 enhets- och komponenttester, inkl. regressionstest mot XSS) och körde igenom den i CI. I den röda körningen [#59](https://github.com/utpost-team/utpost/actions/runs/37607110266) fångade komponenttesterna direkt att tomma tillstånd saknades i `GuidesView` och `ToursView`, och efter fixen blev hela pipelinen (`lint`, `format:check`, `typecheck`, `test` och `build`) grön i körning [#60](https://github.com/utpost-team/utpost/actions/runs/37607570446) och [#61](https://github.com/utpost-team/utpost/actions/runs/37622838665).

## Kvar att förstå

En rad. Tas upp på onsdagens checkpoint.

## Siktar på VG

Nej. (Gäller bara Cloud 12–13 och Fullstack 19–20.)
