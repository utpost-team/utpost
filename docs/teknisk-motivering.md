# Teknisk motivering: Integration

## Beslut
Ett rött integrationstest mot riktiga Postgres och MongoDB får stoppa en merge till `main`, även när lint, typkontroll och klientens tester i Quality är gröna.

## Vad den stoppar och vad den släpper igenom
Jobbet `Integration` i `.github/workflows/ci.yml` startar `postgres:16` och `mongo:8.2` som service-containrar, kör `npm run seed` och `npm run migrate:logs` och sedan `npm run test:api`. Det stoppar fel som bara syns när API:et pratar med en riktig databas: SQL och resolvers som svarar fel, en route som inte finns, en migrering som tappar mätpunkter (`migrate:logs` avslutar med felkod) och N+1, eftersom testet kräver `extensions.databasfragor === 4` för `Turer`. Jag byggde jobbet i [#71](https://github.com/utpost-team/utpost/pull/71) och testerna i [#70](https://github.com/utpost-team/utpost/pull/70). Det är `Integration` i menyn. Jobbet heter likadant hos oss.

Exemplet är PR #94 (CMS-webhooken). Den första commiten hade testerna men inte routen. Quality, Build och Säkerhet var gröna, men Integration blev rött med `expected 404 to be 401` och `expected 404 to be 204`, eftersom `POST /api/cms/webhook` inte fanns. Image och båda Deploy-jobben hoppades över. Fyra minuter senare kom routen, och körningen blev grön. Ingen av de andra kontrollerna hade sett att endpointen saknades, eftersom klientens tester mockar API:et.

Röd körning: https://github.com/utpost-team/utpost/actions/runs/44737793139

Det jobbet inte ser är Contentful. I `routes.test.js` byts alla anrop till `contentful.com` ut mot en `vi.fn()` som svarar `{ items: [] }`. Om Contentful ändrar formen på sitt svar, eller om vår nyckel slutar gälla, är Integration fortfarande grönt. Det märks först i staging. Jobbet ser inte heller Azure-konfigurationen (sidecars på `localhost`, `SEED_ON_START`). Den prövas av Deploy-jobbets väntesteg.

## Alternativet vi valde bort
Att köra integrationstesterna bara vid push till `main`, som Deploy, i stället för som required check på varje PR. Det hade varit rimligt för oss: Deploy körs redan så, och PR:arna hade blivit snabbare utan att vänta på att två databaser startar. Vi valde bort det eftersom ett fel då hamnar på `main` först och upptäcks efteråt. Då måste någon reverta, och under tiden bygger alla andra vidare på en trasig `main`. Ett test som bara körs efteråt varnar, men det stoppar inget.

## Priset
- **Väntetid:** 38 s på en PR och 46 s på `main` (`docs/pipeline.md`), varav 20–25 s bara är att containrarna startar. Jobbet går parallellt med Quality, men Image väntar på det (`needs: [quality, build, integration]`), så varje deploy blir minst så mycket långsammare.
- **Falsklarm:** testerna går mot seedad data, och seeden slumpar till exempel vilka turer som har en guide. Ett test som räknar på exakta antal kan bli rött efter en ändring i seeden fast API:et är rätt. Testfilerna körs efter varandra, eftersom de delar databas, så sviten kan inte göras snabbare genom att köra den parallellt.
- **Underhåll:** image-versionerna står två gånger, i `compose.yml` och i `ci.yml`, och hålls lika för hand (kommentaren `# samma som compose.yml`). Varje ny route med databas behöver ett test här.
- **Pengar:** 0 kr. Repot är publikt, så Actions-minuterna är gratis.

## Vad som hade fått mig att byta
Om jobbet regelbundet tog över ungefär fem minuter, eller om det blev rött utan att något var fel mer än någon gång i månaden, skulle det bromsa mer än det skyddar. Då hade jag flyttat de långsamma eller ostabila testerna till push på `main` och låtit bara de snabba vara required. Om vi slutade använda egna databaser och bara läste genom ett externt API hade det inte heller funnits något kvar för jobbet att testa.

## Dokumentationen jag läste
Sidan: https://docs.github.com/en/actions/using-containerized-services/creating-postgresql-service-containers
Läst: 2026-12-16
Det som avgjorde: sidan visar två sätt. Om jobbet kör i en egen container når man databasen med tjänstens namn (`postgres`). Om jobbet kör direkt på runnern måste porten mappas (`5432:5432`) och databasen nås på `localhost`. Vårt jobb kör direkt på runnern, därför har vi `ports` på båda tjänsterna och `localhost` i `DATABASE_URL` och `MONGO_URL`. Exemplets `--health-cmd pg_isready` med intervall och antal försök är det vi använder för Postgres.
Det den inte svarade på: sidan säger aldrig rakt ut att stegen väntar tills health check är grön, det står bara i en kommentar i exemplet. Den har inte heller något om MongoDB, så kommandot `mongosh --quiet --eval 'db.runCommand({ ping: 1 }).ok'` fick vi lista ut själva.

## Underskrift
Miran Dinc, 2026-12-16

Jag har skrivit det här själv och kan försvara det muntligt.
