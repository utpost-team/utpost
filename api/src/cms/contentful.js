import { config } from '../config.js';

// M9 (skuld 10): redaktionens innehåll bor i ett headless CMS – här Contentful. Den här filen är
// det ENDA stället i Utpost som vet det. Resolvers frågar efter notiser och får dem i schemats
// form; byter ni CMS är det den här filen som skrivs om, inte schemat och inte klienten.
//
// Contentful har två läs-API:er med samma adresser men olika värd och olika nyckel:
//   cdn.contentful.com      + delivery-token  → bara det som är PUBLICERAT
//   preview.contentful.com  + preview-token   → senaste versionen av allt, även UTKAST
// Två tillstånd, två nycklar. Båda nycklarna stannar här på servern (.env) – klienten ser dem aldrig.
const HOSTS = { published: 'https://cdn.contentful.com', preview: 'https://preview.contentful.com' };

// Utan space och nyckel är CMS:et avstängt: appen fungerar, den har bara inga notiser.
// Så kör pipelinen (inga CMS-hemligheter i testerna) och den som inte har satt upp ett space än.
export const cmsConfigured = () => Boolean(config.cmsSpaceId && config.cmsDeliveryToken);

const entries = async (contentType, { preview = false } = {}) => {
  const host = preview ? HOSTS.preview : HOSTS.published;
  const token = preview ? config.cmsPreviewToken : config.cmsDeliveryToken;
  const url =
    `${host}/spaces/${config.cmsSpaceId}/environments/${config.cmsEnvironment}/entries` +
    `?content_type=${contentType}&order=-sys.updatedAt&limit=100`;
  // Nyckeln går i en header, inte i adressen – adresser hamnar i loggar.
  // Fem sekunder räcker: hellre en startsida utan notiser än en startsida som hänger.
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Contentful svarade ${res.status}`);
  return (await res.json()).items;
};

// En länk som redaktören skrivit in ska gå till en webbadress eller en sida hos oss. Allt annat
// (javascript:, data:) blir ingen länk alls – href är också ett ställe där skript kan smita in (M8, A05).
const safeHref = (uri) => (typeof uri === 'string' && /^(https?:\/\/|\/)/.test(uri) ? uri : null);

// Rich text i Contentful är inte HTML utan ett träd av noder: ett dokument med stycken, och i
// styckena textbitar med märken (fet, kursiv) och länkar. Här formas trädet om till det schemat
// lovar. Blocktyper vi inte känner till hoppas över – hellre en bit text för lite än en okänd
// nod som blir något vi inte har bestämt hur det ska se ut.
const has = (node, mark) => (node.marks ?? []).some((m) => m.type === mark);
const toRuns = (nodes, href = null) =>
  (nodes ?? []).flatMap((node) => {
    if (node.nodeType === 'text') {
      return node.value ? [{ text: node.value, bold: has(node, 'bold'), italic: has(node, 'italic'), href }] : [];
    }
    if (node.nodeType === 'hyperlink') return toRuns(node.content, safeHref(node.data?.uri));
    return [];
  });

// Notiser: bara stycken.
export const toParagraphs = (document) =>
  (document?.content ?? [])
    .filter((node) => node.nodeType === 'paragraph')
    .map((node) => ({ runs: toRuns(node.content) }))
    .filter((paragraph) => paragraph.runs.length > 0);

// Guider (M9 steg 4): stycken, rubriker och punktlistor – schemats Block. kind säger vad blocket
// ÄR; hur en rubrik eller lista ser ut bestämmer klienten. En listpunkt i Contentful är en
// list-item med stycken i; vi slår ihop dem till en punkt med textbitar.
const HEADINGS = { 'heading-2': 2, 'heading-3': 3 };
export const toBlocks = (document) =>
  (document?.content ?? []).flatMap((node) => {
    if (node.nodeType === 'paragraph' || HEADINGS[node.nodeType]) {
      const runs = toRuns(node.content);
      if (runs.length === 0) return [];
      const heading = HEADINGS[node.nodeType];
      return [{ kind: heading ? 'heading' : 'paragraph', level: heading ?? null, runs, items: [] }];
    }
    if (node.nodeType === 'unordered-list') {
      const items = (node.content ?? [])
        .filter((item) => item.nodeType === 'list-item')
        .map((item) => ({ runs: toParagraphs(item).flatMap((paragraph) => paragraph.runs) }))
        .filter((item) => item.runs.length > 0);
      return items.length ? [{ kind: 'list', level: null, runs: [], items }] : [];
    }
    return [];
  });

// Contentfuls post → schemats Notice. Fälten heter som redaktionen kallar dem (rubrik, niva);
// schemat håller sig till engelska som resten av API:et. Ett utkast kan sakna fält – därav ??.
const toNotice = (entry, status = 'published') => ({
  id: entry.sys.id,
  title: entry.fields?.rubrik ?? '',
  level: entry.fields?.niva ?? 'info',
  body: toParagraphs(entry.fields?.text),
  guideSlug: entry.fields?.guideSlug ?? null,
  status,
});

// Cachen: Contentful räknar varje anrop (gratisnivån har ett tak per månad), och en notis ändras
// några gånger i veckan – inte 50 gånger i sekunden. Därför hämtar vi högst en gång i minuten och
// svarar ur minnet däremellan. Priset: en publicerad ändring syns efter upp till en minut.
// Guiderna har en egen cache med samma livslängd. Webhooken (routes/cms.js) tömmer båda: när
// redaktören publicerar en ändrad guide syns den direkt, inte först efter en minut.
let cache = { at: 0, notices: null };
let pending = null; // anropet till Contentful som pågår just nu, om något gör det
let guideCache = { at: 0, guides: null };
let guidesPending = null;
export const clearCmsCache = () => {
  cache = { at: 0, notices: null };
  guideCache = { at: 0, guides: null };
};

const fetchNotices = async () => {
  try {
    const notices = (await entries('notis')).map((entry) => toNotice(entry));
    console.log(`cms: hämtade ${notices.length} publicerade notiser från Contentful`);
    cache = { at: Date.now(), notices };
    return notices;
  } catch (err) {
    // CMS:et är ett system till som kan vara nere. Då svarar vi med det vi senast hämtade,
    // eller utan notiser – men resten av sidan ska fortfarande gå att läsa.
    console.error(`cms: kunde inte hämta notiser (${err.message}) – svarar med ${cache.notices ? 'det senast hämtade' : 'en tom lista'}`);
    return cache.notices ?? [];
  }
};

export const publishedNotices = async () => {
  if (!cmsConfigured()) return [];
  if (cache.notices && Date.now() - cache.at < config.cmsCacheSeconds * 1000) return cache.notices;
  // En lista med 40 guider frågar efter notiser 40 gånger på samma gång (Guide.notices). Med kall
  // cache ska det bli ETT anrop till Contentful, inte 40: alla som frågar medan anropet pågår
  // väntar på samma svar.
  pending ??= fetchNotices().finally(() => {
    pending = null;
  });
  return pending;
};

// Contentfuls guide → det resolvern behöver. guideId är guidens id i Postgres – nyckeln som
// kopplar ihop posten med raden (sluggarna slumpas av seed och går inte att lita på).
const toGuide = (entry) => ({
  guideId: Number(entry.fields?.guideId),
  ingress: entry.fields?.ingress ?? null,
  body: toBlocks(entry.fields?.text),
});

const fetchGuides = async () => {
  try {
    const list = (await entries('guide')).map(toGuide).filter((guide) => Number.isInteger(guide.guideId));
    const guides = new Map(list.map((guide) => [guide.guideId, guide]));
    console.log(`cms: hämtade ${guides.size} publicerade guidetexter från Contentful`);
    guideCache = { at: Date.now(), guides };
    return guides;
  } catch (err) {
    console.error(`cms: kunde inte hämta guidetexter (${err.message}) – svarar med ${guideCache.guides ? 'det senast hämtade' : 'inga texter'}`);
    return guideCache.guides ?? new Map();
  }
};

// Alla publicerade guidetexter i ETT anrop, som en Map guideId → { guideId, ingress, body }.
// Guidelistan frågar efter ingressen för varje guide: samma knep som för notiserna – en cachad
// hämtning, och alla som frågar medan den pågår väntar på samma svar. Opublicerade guider finns
// bara som utkast i Contentful, och dem ger delivery-API:et inte ut.
export const publishedGuides = async () => {
  if (!cmsConfigured()) return new Map();
  if (guideCache.guides && Date.now() - guideCache.at < config.cmsCacheSeconds * 1000) return guideCache.guides;
  guidesPending ??= fetchGuides().finally(() => {
    guidesPending = null;
  });
  return guidesPending;
};

// Förhandsgranskningen: preview-API:et ger senaste versionen av allt. Vi hämtar det publicerade
// också, för att kunna säga vad som skiljer: finns posten inte publicerad är den ett utkast (draft),
// finns den men med annat innehåll är den ändrad men inte publicerad (changed). Cachas aldrig –
// redaktören vill se det hen just skrev.
export const previewNotices = async () => {
  const [latest, published] = await Promise.all([entries('notis', { preview: true }), entries('notis')]);
  const publishedFields = new Map(published.map((entry) => [entry.sys.id, JSON.stringify(entry.fields)]));
  return latest.map((entry) => {
    const live = publishedFields.get(entry.sys.id);
    const status = live === undefined ? 'draft' : live === JSON.stringify(entry.fields) ? 'published' : 'changed';
    return toNotice(entry, status);
  });
};
