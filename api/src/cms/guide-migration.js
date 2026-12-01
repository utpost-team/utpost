// M9 steg 4: guiderna flyttar ut ur databasen (guides.body_html) till Contentful.
//
// Här bor logiken, utan nät och utan databas, så att den går att testa (guide-migration.test.js):
//   ingressFrom()      – kort ingress till guidelistan, ur första stycket
//   guideContentType   – innehållstypen Guide (teamets kontrakt: guideId, ingress, text)
//   guideFields()      – en rad ur guides → postens fält
//   createCmaClient()  – anrop till Content Management API, strypt under gratisnivåns tak, med omförsök vid 429
//   migrateGuides()    – innehållstyp + alla guider, upsert på fasta id:n (guide-<id>) → inga dubbletter
// Själva körningen (miljövariabler, Postgres, utskrift) är scripts/cms-migrate-guides.mjs.
import { htmlToRichText } from './html-to-richtext.js';

export const INGRESS_MAX = 180;

const plainText = (node) =>
  node.nodeType === 'text' ? node.value : (node.content ?? []).map(plainText).join('');

// Kortar av vid ett ordslut och sätter … efter, så att resultatet (med …) är högst max tecken.
export const truncate = (text, max = INGRESS_MAX) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
};

/**
 * Ingressen: texten i första stycket (<p>), utan taggar, högst 180 tecken. Finns inget stycke tas
 * första blocket med text (rubrik eller listpunkt). Tom sträng om HTML:en saknar text.
 * @param {string} html
 */
export const ingressFrom = (html, max = INGRESS_MAX) => {
  const blocks = htmlToRichText(html).content;
  const first = blocks.find((b) => b.nodeType === 'paragraph') ?? blocks[0];
  return first ? truncate(plainText(first).trim(), max) : '';
};

// Innehållstypen Guide. Titel, region, svårighet, längd, bild, publicerad och författare stannar i
// Postgres – Contentful äger bara texten. guideId är kopplingen: samma tal som guides.id.
export const guideContentType = {
  name: 'Guide',
  description: 'Guidens redaktionella text. Titel, region, längd m.m. finns kvar i Utposts databas (guides.id = guideId).',
  displayField: 'ingress',
  fields: [
    {
      id: 'guideId',
      name: 'Guide-id',
      type: 'Integer',
      required: true,
      localized: false,
      validations: [{ unique: true }],
    },
    {
      id: 'ingress',
      name: 'Ingress',
      type: 'Symbol',
      required: true,
      localized: false,
      validations: [{ size: { max: INGRESS_MAX }, message: `Högst ${INGRESS_MAX} tecken – den visas i guidelistan` }],
    },
    {
      id: 'text',
      name: 'Text',
      type: 'RichText',
      required: false,
      localized: false,
      validations: [
        { enabledMarks: ['bold', 'italic'], message: 'Bara fet och kursiv text' },
        {
          enabledNodeTypes: ['heading-2', 'heading-3', 'unordered-list', 'hyperlink'],
          message: 'Bara stycken, rubriker (nivå 2 och 3), punktlistor och länkar',
        },
      ],
    },
  ],
};

export const entryId = (guideId) => `guide-${guideId}`;

/**
 * En rad ur guides → postens fält, ett värde per språk.
 * @param {{ id: number, title: string, body_html: string }} row
 * @param {string} locale
 */
export const guideFields = (row, locale) => {
  const ingress = ingressFrom(row.body_html) || truncate(row.title);
  return {
    guideId: { [locale]: row.id },
    ingress: { [locale]: ingress },
    text: { [locale]: htmlToRichText(row.body_html) },
  };
};

// Jämför två JSON-värden oberoende av nycklarnas ordning (Contentful svarar inte i samma ordning som vi skickar).
const stable = (v) =>
  Array.isArray(v)
    ? `[${v.map(stable).join(',')}]`
    : v && typeof v === 'object'
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${stable(v[k])}`)
          .join(',')}}`
      : JSON.stringify(v);
export const sameJson = (a, b) => stable(a) === stable(b);

// Publicerad och inte ändrad sedan dess: varje skrivning höjer version med 1, publiceringen också.
export const isPublishedAndCurrent = (sys) => Boolean(sys.publishedVersion) && sys.version === sys.publishedVersion + 1;

export class CmaError extends Error {}

/**
 * Klient mot Content Management API. Anropen går ett i taget med minst minIntervalMs mellan
 * starterna (1000/6 ≈ 167 ms → högst 6 per sekund; gratisnivån tillåter 7). Svarar Contentful
 * ändå 429 väntar klienten så många sekunder som X-Contentful-RateLimit-Reset säger (annars 1 s)
 * och försöker igen, högst maxRetries gånger. Alla andra fel kastas direkt, med metod, sökväg och status.
 */
export const createCmaClient = ({
  space,
  environment = 'master',
  token,
  fetch: fetchImpl = globalThis.fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  now = () => Date.now(),
  minIntervalMs = Math.ceil(1000 / 6),
  maxRetries = 5,
}) => {
  const base = `https://api.contentful.com/spaces/${space}/environments/${environment}`;
  const stats = { calls: 0, retries: 0 };
  let lastStart = -Infinity;

  const cma = async (method, path, { body, version, contentType } = {}) => {
    for (let attempt = 0; ; attempt++) {
      const wait = lastStart + minIntervalMs - now();
      if (wait > 0) await sleep(wait);
      lastStart = now();
      stats.calls++;
      const res = await fetchImpl(base + path, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/vnd.contentful.management.v1+json',
          ...(version !== undefined ? { 'X-Contentful-Version': String(version) } : {}),
          ...(contentType ? { 'X-Contentful-Content-Type': contentType } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (res.status === 429) {
        if (attempt >= maxRetries) {
          throw new CmaError(`${method} ${path} → 429 efter ${maxRetries} omförsök – för många anrop, försök igen om en stund`);
        }
        const reset = Number(res.headers?.get?.('X-Contentful-RateLimit-Reset'));
        const seconds = Number.isFinite(reset) && reset > 0 ? reset : 1;
        stats.retries++;
        console.warn(`cms: 429 från Contentful, väntar ${seconds} s (försök ${attempt + 1}/${maxRetries})`);
        await sleep(seconds * 1000);
        continue;
      }
      if (res.status === 404 && method === 'GET') return null;
      if (!res.ok) throw new CmaError(`${method} ${path} → ${res.status}: ${(await res.text()).slice(0, 400)}`);
      return res.status === 204 ? null : res.json();
    }
  };
  return { cma, stats };
};

// Alla poster av typen guide (även utkast – CMA ser allt), som Map postens id → post.
const existingGuides = async (cma) => {
  const byId = new Map();
  for (let skip = 0; ; ) {
    const page = await cma('GET', `/entries?content_type=guide&limit=1000&skip=${skip}`);
    for (const e of page.items) byId.set(e.sys.id, e);
    skip += page.items.length;
    if (!page.items.length || skip >= page.total) return byId;
  }
};

/**
 * Hela migreringen. Går att köra om: innehållstypen och posterna har fasta id:n och skrivs på plats
 * med X-Contentful-Version. En post vars fält redan stämmer skrivs inte om, och en publicerad post
 * som inte ändrats publiceras inte igen – en omkörning utan ändringar kostar 5 anrop.
 * Guider med published = false skrivs men publiceras inte (utkast, syns bara i preview); var de
 * publicerade i Contentful avpubliceras de.
 * @param {{ cma: Function, rows: { id: number, title: string, body_html: string, published: boolean }[], log?: Function }} opts
 */
export const migrateGuides = async ({ cma, rows, log = () => {} }) => {
  const summary = { created: 0, updated: 0, unchanged: 0, published: 0, unpublished: 0, drafts: 0 };

  const locales = await cma('GET', '/locales');
  const locale = locales.items.find((l) => l.default)?.code;
  if (!locale) throw new CmaError('Hittade inget standardspråk i spacet');

  const befintlig = await cma('GET', '/content_types/guide');
  const typ = await cma('PUT', '/content_types/guide', { body: guideContentType, version: befintlig?.sys.version });
  await cma('PUT', '/content_types/guide/published', { version: typ.sys.version });
  log(`✓ innehållstypen Guide (${guideContentType.fields.length} fält), språk ${locale}`);

  const existing = await existingGuides(cma);

  for (const row of rows) {
    const id = entryId(row.id);
    const fields = guideFields(row, locale);
    const finns = existing.get(id);
    let post = finns;
    let status;
    if (finns && sameJson(finns.fields, fields)) {
      summary.unchanged++;
      status = 'oförändrad';
    } else {
      post = await cma('PUT', `/entries/${id}`, { body: { fields }, version: finns?.sys.version, contentType: 'guide' });
      summary[finns ? 'updated' : 'created']++;
      status = finns ? 'uppdaterad' : 'skapad';
    }

    if (row.published) {
      if (!isPublishedAndCurrent(post.sys)) {
        await cma('PUT', `/entries/${id}/published`, { version: post.sys.version });
        summary.published++;
      }
    } else {
      summary.drafts++;
      if (post.sys.publishedVersion) {
        await cma('DELETE', `/entries/${id}/published`, { version: post.sys.version });
        summary.unpublished++;
      }
    }
    log(`✓ ${id.padEnd(9)} ${row.published ? 'publicerad' : 'utkast    '}  ${status}`);
  }
  return summary;
};
