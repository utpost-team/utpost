# Teknisk motivering: Säkerhet

## Beslut
En känd sårbarhet på nivå HIGH eller CRITICAL som det finns en fix för får stoppa en merge, även när PR:en inte har orsakat den.

## Vad den stoppar och vad den släpper igenom
Jobbet *Säkerhet* kör `npm audit`, Trivy mot repot, Trivy mot api-imagen och ZAP mot den körande appen. Rulesetet på `main` kräver att det är grönt.

Den 2 december stoppade det PR #99, som bara handlade om prestandabudgeten. Trivy hittade sju HIGH i Alpine-paketen `busybox`, `libcrypto3` och `libssl3` i api-imagen. Dagen innan var samma Dockerfile grön på `main`, så sårbarheterna hade blivit kända över natten utan att vi ändrat något.

Röd körning: https://github.com/utpost-team/utpost/actions/runs/46845666345

Fixen blev en rad i `api/Dockerfile`, `RUN apk upgrade --no-cache`, i samma PR. Nästa körning var grön: https://github.com/utpost-team/utpost/actions/runs/46848105004

Det jobbet inte ser:

- Trivy skannar bara api-imagen, inte client-imagen med nginx.
- En sårbarhet utan fix släpps igenom (`ignore-unfixed: true`).
- ZAP baseline är passiv. Den såg aldrig att `PUT /api/guides/:id` gick att anropa utan att vara redaktör. Det var ett integrationstest i M8 som hittade det.
- En sårbarhet som blir känd efter merge syns inte förrän någon öppnar nästa PR.

## Alternativet vi valde bort
En schemalagd skanning av `main` varje natt som öppnar en issue i stället för att stoppa en PR. Då hade PR #99 gått igenom direkt, och problemet hade hamnat hos den som läser issues.

Vi är ett litet team och ingen har som uppgift att läsa nattliga körningar. En PR tittar vi redan på. Därför ligger stoppet där någon faktiskt ser det.

## Priset
- **Väntetid:** Säkerhet är det längsta jobbet som krävs för merge, 145 s. Bygget av imagerna (35 s) och ZAP (62 s) står för två tredjedelar av tiden.
- **Stopp som PR:en inte orsakat:** PR #99 var röd i 22 minuter, från 08:47 till 09:09, för något som inte hade med den att göra. Den som ville merga en prestandabudget fick laga en Dockerfile först.
- **Fixen har ett eget pris:** med `apk upgrade` ger samma Dockerfile olika paket olika dagar. Imagen är inte längre exakt det som står i basimagen.
- **Underhåll:** någon måste hålla `.trivyignore` (ett undantag, `DS-0002`) och `.zap/rules.tsv` (14 regler) uppdaterade.

## Vad som hade fått mig att byta
- Om en PR stoppas av något den inte orsakat oftare än ungefär en gång i månaden, eller om en sådan fix tar mer än en timme, flyttar jag image-skanningen till ett schemalagt jobb. PR:en kör då bara `npm audit` och Trivy mot repot.
- Om vi får en produktionsmiljö räcker inte stoppet i PR:en. Då behövs den schemalagda skanningen också, eftersom en sårbarhet kan bli känd utan att någon öppnar en PR.

## Dokumentationen jag läste
Sidan: https://trivy.dev/latest/docs/configuration/filtering/
Läst: 2026-12-11
Det som avgjorde: `--ignore-unfixed` visar bara sårbarheter med status *fixed*. Tillsammans med `severity: HIGH,CRITICAL` betyder det att varje rött fynd går att laga med en uppgradering. Det är därför jobbet får stoppa: det kräver aldrig något vi inte kan göra.
Det den inte svarade på: vad man gör när ett fynd dyker upp utan att koden har ändrats, alltså om man ska skanna på schema eller i PR:en. Sidan säger inte heller något om `exit-code`. Det står i README för trivy-action, där standardvärdet är `0`. Utan vår rad `exit-code: '1'` hade jobbet aldrig blivit rött.

