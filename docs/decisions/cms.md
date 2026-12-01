# Beslutsdokument: CMS

*Ett av teamets beslutsdokument. Skrivs i M9. Högst en sida. Ni ska inte utvärdera marknaden, ni ska kunna försvara valet: varför det här räcker för Utpost, vad ni valde bort, och vad som hade fått er att byta.*

**Datum:** 2026-12-01
**Beslut:** Redaktionens innehåll – notiser och guidernas text – bor i Contentful (gratisnivån) och läses av API:et bakom GraphQL. Allt appen filtrerar, sorterar och joinar på (titel, region, svårighetsgrad, längd, bild, publicerad, författare) ligger kvar i Postgres.

## Bakgrund
Skuld 10: guidetexten låg som `body_html` i Postgres, med kommentaren *”Redaktionen skickar in HTML som vi klistrar in här. Fungerar.”* (`api/src/db/schema.js`), och sattes in med `v-html` i `GuideDetailView.vue`. Varje rättat stavfel blev ett mejl till en utvecklare, en SQL-ändring och en deploy – och varje inklistrad tagg ett ställe där skript kunde smita in (M8).

## Innehållsmodellen
| Innehållstyp | Fält | Typ | Varför ett eget fält |
|---|---|---|---|
| Notis (`notis`) | `rubrik` | Short text, krävs, max 80 | Visas ensam i listor och är postens namn i Contentful |
| Notis | `niva` | Short text, `info` / `varning` | Vad notisen *är*; klienten väljer utseendet, redaktören väljer ingen färg |
| Notis | `text` | Rich text: stycken, fet, kursiv, länk | Själva budskapet, utan rubriker eller bilder som kan bryta layouten |
| Notis | `guideSlug` | Short text, valfri, `^[a-z0-9-]+$` | Kopplar notisen till en guide så den visas på guidesidan |
| Guide (`guide`) | `guideId` | Integer, krävs, unik | Nyckeln till raden i Postgres (`guides.id`) |
| Guide | `ingress` | Short text | Kort lockande text till listor – i dag kapas `body_html` mitt i en tagg |
| Guide | `text` | Rich text: stycke, rubrik 2/3, punktlista, fet, kursiv, länk | Guidens brödtext. Inga tabeller, inbäddningar eller färger – redaktören kan inte förstöra layouten |

**Innehåll eller data:** text som en människa skriver och läser är innehåll. Det appen räknar med eller frågar på är data och stannar i Postgres. API:et hittar guidens post via id:t `guide-<guides.id>` och fältet `guideId` – inte via slug (se Konsekvenser). Opublicerade guider (`published=false` i seeden) blir utkast i Contentful och syns bara i förhandsgranskningen. Notisens koppling är `guideSlug` och inte ett Reference-fält: slugen är det som står i adressen och lever i Postgres, en Reference skulle peka på en guidepost som API:et ändå måste översätta till en Postgres-rad, och så kan notiser redigeras utan att guiderna finns i CMS:et.

## Alternativ
| | Det vi valde: Contentful | Det vi valde bort: Markdown-filer i repot |
|---|---|---|
| Vad det är | Headless CMS som SaaS, läses via delivery- och preview-API | En `.md`-fil per guide och notis, läses vid bygget eller av API:et |
| Vem kan redigera, och hur | Redaktionen i webbgränssnittet, publicerar själv | Den som kan git: gren, PR, granskning, merge och deploy för varje ändring |
| Utkast och förhandsgranskning | Inbyggt: utkast, preview-API, vår `previewNotices` | Finns inte utan att vi bygger det (förhandsgranskningsmiljö per gren) |
| Vad det kostar oss | 0 kr, men data i USA, gränser och inlåsning i Contentfuls API | 0 kr, versionerat i git, ingen lagring i USA, inga API-gränser, ingen inlåsning |

## Motivering
Utposts redaktion är inte utvecklare och ändrar guider och notiser några gånger i veckan. De vill publicera utan att mejla en utvecklare och utan att vänta på en deploy, och de vill se ett utkast innan det går ut. Markdown i repot är ett bra val för ett team som själv skriver texterna, men för vår redaktion är det skuld 10 igen: en utvecklare mellan texten och besökaren. Contentful ger redigering, utkast och förhandsgranskning från dag ett, och gratisnivån räcker för den trafik och mängd innehåll vi har.

## Vad som hade fått oss att byta
- **Lansering:** gratisnivån är till för att testa och lära, inte för kommersiellt bruk. Den dag Utpost lanseras byter vi till betald nivå eller ett CMS vi driftar själva (Strapi, Directus) – det senare också om vi vill ha datan i EU.
- **100 000 API-anrop i månaden:** taket gäller allt tillsammans. Växer trafiken så att cachen inte räcker, eller vill vi tömma cachen oftare, är det dags att byta nivå.
- Övriga gränser (25 innehållstyper, 10 000 poster, 7 skrivningar/s) är långt borta, men villkoren kan ändras utan att vi frågas. Inga personuppgifter får läggas i innehållet, eftersom det lagras i USA.

## Konsekvenser
- **Nyckeln mellan Postgres och Contentful:** seeden slumpar titlar och därmed slugar, och staging seedar om vid varje kallstart (`SEED_ON_START`), så slugen kan inte vara nyckeln. `guides.id` är stabilt 1–40 (`truncate … restart identity` och en fast insert-loop), därför `guide-<id>` och `guideId`. Risk: ändras ordningen eller antalet guider i seeden pekar posterna på fel guide.
- **Gränserna:** `npm run cms:migrate-guides` gör fem fasta anrop (locales, innehållstypen, en lista över befintliga guider) och sedan bara det som ändrats: en skrivning och, för publicerade guider, en publicering. Första körningen ≈ 80 anrop (cirka 14 s, högst 6 per sekund), en omkörning utan ändringar 5; vid 429 väntar det `X-Contentful-RateLimit-Reset` och försöker igen. I drift: ett anrop per `CMS_CACHE_SECONDS` (60 s) för notiser och ett för guider, oavsett antal besökare.
- **När CMS:et är nere eller avstängt:** API:et svarar med det senast hämtade, annars tomt. Guidesidan visar ”Guidens text kunde inte hämtas just nu.” men titel, region och längd (Postgres) syns; notislistan blir tom.
- **Hur snabbt en publicering syns:** webhooken (Entry publish/unpublish → `POST /api/cms/webhook` med hemlig header) tömmer cachen direkt. Utan webhook upp till 60 s, och delivery-API:ets CDN kan ge den gamla versionen några sekunder till.
- **Byta CMS:** bara `api/src/cms/contentful.js` (och migreringsskriptet) skrivs om. GraphQL-schemat och klienten berörs inte.

**Skrivet av:** Andreas Stratmann
