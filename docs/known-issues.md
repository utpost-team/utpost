# Kända brister – Utpost v1.0

*Listan gårs igenom i staging som en användare. En brist är kritisk om appen inte går att nå, inloggningen inte fungerar, data går förlorad på ett sätt vi inte valt, eller en känd sårbarhet står öppen. Inget nedan är kritiskt.*

**Staging:** https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io  
**Kontrollerat mot:** commit `11bffc9` (samma sha som `/api/health` 2026-12-16)

| # | Brist | Påverkan | Varför den inte stoppar v1.0 |
|---|---|---|---|
| 1 | Första anropet efter paus tar ~30 s (appen skalar till noll) | Besökaren väntar medan containrarna startar och seedar | Medvetet hostingval för staging (`docs/decisions/hosting.md`). Vi väcker appen minst tio minuter före redovisningen (`docs/demo.md`). Inte en bugg i koden. |
| 2 | All användardata i staging försvinner vid kallstart / ny deploy | Turer och konton som skapas i staging finns bara tills nästa seed | Samma beslut: sidecars utan volym + `SEED_ON_START=1`. Testdata, ingen riktig användare. Produktion skulle byta till managed databaser (står i hosting-dokumentet). |
| 3 | Omladdning av sidan loggar ut | Token ligger bara i minnet, inte i `localStorage` | Medvetet efter M8 (`docs/security.md`): XSS ska inte kunna läsa token. Nästa steg är refresh-token i httpOnly-cookie – inte byggt. Inloggningen fungerar; användaren loggar in igen. |
| 4 | Ingen rate limiting på `POST /api/auth/login` | Ett skript kan gissa lösenord i den takt API:et svarar (scrypt bromsar lite) | Staging har seedade teslösenord, inte riktiga konton. Ingen känd öppen sårbarhet i auth-kedjan (hash, JWT, ägarkontroll) – se `docs/security.md`. Broms läggs före produktion. |
| 5 | Misslyckade inloggningar / 401 / 403 loggas inte | Vi ser inte brute-force eller behörighetsmissar i loggen | Appen fungerar. Det är övervakning som saknas, inte ett hål som ger access. Står som A09 i `docs/security.md`. |
| 6 | Stulen JWT går inte att återkalla före utgång | Token gäller högst en timme | Kort livstid (1 h) begränsar skadan. Ingen refresh-token än. Inte samma sak som trasig inloggning. |
| 7 | GraphiQL och introspection är på i staging | Schemat syns på `GET /graphql` | Samma data som publika läsningar. Mutation `createTour` kräver token. Stängs av före produktion. |
| 8 | Guidernas HTML från servern är tom (`Vite App`, CSR) | Sökmotorer och länkförhandsvisning ser ingen guidetext | Medvetet renderingsval (`docs/decisions/rendering.md`). LCP under 2,5 s. Inte trasigt för inloggade användare. |
| 9 | `tour_logs` i Postgres speglas till Mongo via `migrate:logs` | REST kan fortfarande läsa Postgres-källan; GraphQL läser Mongo | Delvis migrering (`docs/debt.md` #25, `docs/decisions/databas.md`). Ingen dataförlust i normal användning; seed + migrate körs vid start. |
| 10 | Registrering öppen utan e-postverifiering | Vem som helst kan skapa medlemskonto | Förväntat i staging/kursmiljö. Inga personuppgifter att skydda bortom testdata. |
| 11 | nginx-imagen startar som root (Trivy DS-0002 undantagen) | Teoretisk attackyta i containern | nginx byter till användaren `nginx` för arbetsprocesserna. Dokumenterat i `.trivyignore` och `docs/security.md`. |
| 12 | CSS/tokens och Express 5 inte färdigstädade | Mindre underhållsskuld, ingen synlig felaktig funktion | Se `docs/debt.md` #22–#23. Appen når, auth fungerar, ingen öppen känd sårbarhet i de beroenden Säkerhet-jobbet släpper igenom. |

## Det vi släpper v1.0 med (en rad för onsdagens varv)

**Brist 1 + 2:** staging skalar till noll och seedar om. Det är irriterande men inte kritiskt – appen går att nå efter kallstart, inloggningen fungerar mot seedade konton (`medlem@utpost.se` / `hemligt123`), och ingen produktionsdata finns att förlora. Valet står i `docs/decisions/hosting.md`.
