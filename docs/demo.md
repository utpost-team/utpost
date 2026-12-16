# Redovisning fredag 18/12

**Adress i molnet:** https://utpost-team.wonderfulstone-abf1c527.swedencentral.azurecontainerapps.io · **Version:** `v1.0` (sha: den som `/api/health` visar efter tagg) · **Plats i ordningen:** lottas onsdag 16/12  
**Tid:** 12 min presentation + 8 min individuella följdfrågor  
**Team:** Andreas, Ernest, Mirko, YoViking

## Körschema

| Minut | Vad som visas | Vem | Reserv om molnet inte svarar |
|---|---|---|---|
| 0–2 | Utpost före/efter: skuld **#2** (klartextlösenord) → scrypt i `docs/debt.md`, login med `medlem@utpost.se` | Ernest | Skärmdump: lyckad login + raden *betald* i `docs/debt.md` på GitHub |
| 2–4 | Arkitekturen: Mermaid-skissen i README (klient, API, Postgres, Mongo, Contentful, Function, pipeline) | Andreas | Samma skiss i README på GitHub (renderas utan molnet) |
| 4–6 | Moment i appen: guider + notis från CMS (Contentful), en guidesida med rich text | Mirko | Skärmdump guidesida + `docs/decisions/cms.md` |
| 6–8 | Moment i appen: turlista (GraphQL) + skapa/visa tur inloggad; nämn bildupload → Azure Function | YoViking | Skärmdump turlista + `docs/decisions/serverless.md` |
| 8–10 | Ett beslut försvarat: **hosting** – Container Apps till noll, alternativet VM/App Service, priset kallstart | Andreas | `docs/decisions/hosting.md` på GitHub |
| 10–12 | Känd brist vi släpper: kallstart + seed om (known-issues #1–2), varför inte kritisk | Ernest | `docs/known-issues.md` |

## Före start

- [ ] `/api/health` svarar och visar sha:n för den commit som är `v1.0` / M12
- [ ] Appen väckt minst tio minuter före vår tur (`curl` mot health i loop)
- [ ] Flikarna öppna, i ordning: staging startsida · `/guider` · `/turer` · `/profil` (inloggad) · `/logga-in` (utloggad) · README på GitHub · `docs/debt.md` · `docs/known-issues.md` · `docs/decisions/hosting.md`
- [ ] Inloggad i en flik (`medlem@utpost.se` / `hemligt123`), utloggad i en annan
- [ ] Reserven på skrivbordet: mappen `docs/demo-reserv/` (skärmdumpar) eller samma bilder lokalt

## Om något går fel

| Om | Då |
|---|---|
| Molnet svarar inte | Visa reserv-skärmdumpar och säg vad som skulle ha synts; arkitektur + beslut ur GitHub |
| Inloggningen fungerar inte | Byt till seed-kontot `redaktor@utpost.se` / `hemligt123`, eller visa skärmdump av lyckad login |
| Vi ligger efter i tid | Stryk först minut 6–8 (Function-detalj); behåll skuld, arkitektur, beslut, känd brist |

## Seedade konton (staging / lokal seed)

| E-post | Lösenord | Roll |
|---|---|---|
| `medlem@utpost.se` | `hemligt123` | member |
| `redaktor@utpost.se` | `hemligt123` | editor |

## Generalrepet fredag 11/12

- **Inför team:** (fyll i vilket team ni körde inför)
- **Hur lång det blev:** (fyll i) min (mål 12)
- **Vad responsen sa:** (klistra in punkter från Genrep-responsmallen)
- **Vad vi ändrade i körschemat:** (t.ex. bytte ordning / kortade tur-momentet)
- **Reserven provad:** nej – skärmdumpar tas före onsdag 16/12 och läggs i `docs/demo-reserv/` eller på visningsdatorn

> **Att göra i teamet innan onsdagens uppföljning:** fyll raderna ovan med det som faktiskt hände på genrepet 11/12, och se till att minst en uppsättning skärmdumpar finns (startsida, login, guider, turer, health-json).
