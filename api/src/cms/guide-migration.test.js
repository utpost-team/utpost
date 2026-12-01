import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  ingressFrom,
  truncate,
  guideFields,
  guideContentType,
  createCmaClient,
  migrateGuides,
  sameJson,
  INGRESS_MAX,
} from './guide-migration.js';

// Enhetstester för guidemigreringen (M9 steg 4). Contentful anropas aldrig: fetch byts mot en
// funktion och klockan mot en låtsasklocka, så testerna går i pipelinen utan nycklar och utan nät.
afterEach(() => vi.restoreAllMocks());

describe('ingressFrom', () => {
  it('tar texten i första <p>, utan taggar', () => {
    expect(ingressFrom('<h2>Om leden</h2><p>En <em>fin</em> led i Dalarna.</p><p>Mer.</p>')).toBe('En fin led i Dalarna.');
  });

  it('kortar av vid ett ordslut med … och håller sig under maxlängden', () => {
    const lang = `<p>${'ord '.repeat(100)}</p>`;
    const ingress = ingressFrom(lang);
    expect(ingress.length).toBeLessThanOrEqual(INGRESS_MAX);
    expect(ingress.endsWith('ord…')).toBe(true);
    expect(truncate('kort')).toBe('kort');
  });

  it('utan stycke tas första blocket med text, utan text blir det tom sträng', () => {
    expect(ingressFrom('<h2>Bara rubrik</h2>')).toBe('Bara rubrik');
    expect(ingressFrom('<p> </p>')).toBe('');
  });
});

describe('guideFields och innehållstypen', () => {
  it('guideId = guides.id, ingressen ur första stycket och texten som rich text', () => {
    const f = guideFields({ id: 7, title: 'Norra Myrleden 7', body_html: '<p>Hej</p>' }, 'sv-SE');
    expect(f.guideId).toEqual({ 'sv-SE': 7 });
    expect(f.ingress).toEqual({ 'sv-SE': 'Hej' });
    expect(f.text['sv-SE'].nodeType).toBe('document');
  });

  it('ingressen faller tillbaka på titeln när HTML:en saknar text (fältet är obligatoriskt)', () => {
    expect(guideFields({ id: 1, title: 'Titel', body_html: '' }, 'sv').ingress).toEqual({ sv: 'Titel' });
  });

  it('har exakt kontraktets fält', () => {
    expect(guideContentType.fields.map((f) => [f.id, f.type])).toEqual([
      ['guideId', 'Integer'],
      ['ingress', 'Symbol'],
      ['text', 'RichText'],
    ]);
    expect(guideContentType.displayField).toBe('ingress');
  });

  it('sameJson bryr sig inte om nycklarnas ordning', () => {
    expect(sameJson({ a: 1, b: [{ c: 2, d: 3 }] }, { b: [{ d: 3, c: 2 }], a: 1 })).toBe(true);
    expect(sameJson({ a: 1 }, { a: 2 })).toBe(false);
  });
});

// Ett svar som fetch skulle ge.
const svar = (status, body, headers = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (h) => headers[h] ?? null },
  json: async () => body,
  text: async () => JSON.stringify(body),
});

// Låtsasklocka: sleep flyttar fram tiden direkt i stället för att vänta.
const fakeClock = () => {
  let t = 0;
  const sleeps = [];
  return {
    now: () => t,
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
    sleeps,
  };
};

describe('createCmaClient', () => {
  it('stryper till högst 6 anrop i sekunden', async () => {
    const clock = fakeClock();
    const starts = [];
    const fetch = vi.fn(async () => {
      starts.push(clock.now());
      return svar(200, {});
    });
    const { cma, stats } = createCmaClient({ space: 's', token: 't', fetch, ...clock });
    for (let i = 0; i < 12; i++) await cma('GET', '/x');
    expect(stats.calls).toBe(12);
    // Inom varje sekundfönster: högst 6 starter.
    for (const s of starts) expect(starts.filter((x) => x >= s && x < s + 1000).length).toBeLessThanOrEqual(6);
  });

  it('väntar X-Contentful-RateLimit-Reset sekunder vid 429 och försöker igen', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const clock = fakeClock();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(svar(429, {}, { 'X-Contentful-RateLimit-Reset': '3' }))
      .mockResolvedValueOnce(svar(429, {}))
      .mockResolvedValueOnce(svar(200, { ok: 1 }));
    const { cma, stats } = createCmaClient({ space: 's', token: 't', fetch, ...clock });
    expect(await cma('GET', '/x')).toEqual({ ok: 1 });
    expect(clock.sleeps).toContain(3000); // headerns värde
    expect(clock.sleeps).toContain(1000); // utan header: 1 s
    expect(stats).toEqual({ calls: 3, retries: 2 });
  });

  it('ger upp efter maxRetries gånger 429', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetch = vi.fn(async () => svar(429, {}));
    const { cma } = createCmaClient({ space: 's', token: 't', fetch, maxRetries: 2, ...fakeClock() });
    await expect(cma('GET', '/x')).rejects.toThrow(/429 efter 2 omförsök/);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('andra fel kastas direkt med metod, sökväg och status – 404 på GET blir null', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(svar(422, { message: 'fel fält' })).mockResolvedValueOnce(svar(404, {}));
    const { cma } = createCmaClient({ space: 's', token: 't', fetch, ...fakeClock() });
    await expect(cma('PUT', '/entries/guide-1', { body: {} })).rejects.toThrow(/PUT \/entries\/guide-1 → 422.*fel fält/);
    expect(await cma('GET', '/entries/guide-2')).toBeNull();
  });

  it('skickar version och innehållstyp som headers mot rätt space och miljö', async () => {
    const fetch = vi.fn(async () => svar(200, {}));
    const { cma } = createCmaClient({ space: 'sp', environment: 'dev', token: 't', fetch, ...fakeClock() });
    await cma('PUT', '/entries/guide-1', { body: { fields: {} }, version: 4, contentType: 'guide' });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://api.contentful.com/spaces/sp/environments/dev/entries/guide-1');
    expect(init.headers['X-Contentful-Version']).toBe('4');
    expect(init.headers['X-Contentful-Content-Type']).toBe('guide');
  });
});

// Ett litet låtsas-Contentful i minnet: content type, poster, versioner och publicering.
const fakeSpace = () => {
  const entries = new Map();
  let typeVersion = 0;
  const calls = [];
  const cma = async (method, path, { body, version } = {}) => {
    calls.push(`${method} ${path.split('?')[0]}`);
    if (path === '/locales') return { items: [{ code: 'sv', default: true }] };
    if (path === '/content_types/guide') return method === 'GET' ? (typeVersion ? { sys: { version: typeVersion } } : null) : { sys: { version: ++typeVersion } };
    if (path === '/content_types/guide/published') return { sys: { version: ++typeVersion } };
    if (path.startsWith('/entries?')) return { items: [...entries.values()].map((e) => structuredClone(e)), total: entries.size };
    const [, id, published] = /^\/entries\/([^/]+)(\/published)?$/.exec(path);
    const e = entries.get(id);
    if (e && e.sys.version !== version) throw new Error(`409 fel version för ${id}`);
    if (!published) {
      const next = { sys: { id, version: (e?.sys.version ?? 0) + 1, publishedVersion: e?.sys.publishedVersion }, fields: structuredClone(body.fields) };
      entries.set(id, next);
      return structuredClone(next);
    }
    if (method === 'PUT') e.sys = { ...e.sys, publishedVersion: e.sys.version, version: e.sys.version + 1 };
    else e.sys = { ...e.sys, publishedVersion: undefined, version: e.sys.version + 1 };
    return structuredClone(e);
  };
  return { cma, entries, calls };
};

const rows = [
  { id: 1, title: 'Gamla Myrleden 1', body_html: '<h2>Om</h2><p>Första.</p>', published: false },
  { id: 2, title: 'Stora Hällstigen 2', body_html: '<p>Andra.</p>', published: true },
  { id: 3, title: 'Lilla Sjörundan 3', body_html: '<p>Tredje.</p>', published: true },
];

describe('migrateGuides', () => {
  it('första körningen: skapar alla, publicerar de publicerade och lämnar resten som utkast', async () => {
    const space = fakeSpace();
    const s = await migrateGuides({ cma: space.cma, rows });
    expect(s).toEqual({ created: 3, updated: 0, unchanged: 0, published: 2, unpublished: 0, drafts: 1 });
    expect([...space.entries.keys()]).toEqual(['guide-1', 'guide-2', 'guide-3']);
    expect(space.entries.get('guide-1').sys.publishedVersion).toBeUndefined();
    expect(space.entries.get('guide-2').sys.publishedVersion).toBeTruthy();
    expect(space.entries.get('guide-2').fields.guideId).toEqual({ sv: 2 });
    // locales + typ (GET, PUT, publicera) + lista poster + 3 skrivningar + 2 publiceringar
    expect(space.calls).toHaveLength(10);
  });

  it('en omkörning utan ändringar skriver ingenting och skapar inga dubbletter', async () => {
    const space = fakeSpace();
    await migrateGuides({ cma: space.cma, rows });
    space.calls.length = 0;
    const s = await migrateGuides({ cma: space.cma, rows });
    expect(s).toEqual({ created: 0, updated: 0, unchanged: 3, published: 0, unpublished: 0, drafts: 1 });
    expect(space.entries.size).toBe(3);
    expect(space.calls).toEqual([
      'GET /locales',
      'GET /content_types/guide',
      'PUT /content_types/guide',
      'PUT /content_types/guide/published',
      'GET /entries',
    ]);
  });

  it('ändrad text uppdateras och publiceras om; en guide som avpublicerats i databasen avpubliceras', async () => {
    const space = fakeSpace();
    await migrateGuides({ cma: space.cma, rows });
    const andrade = [rows[0], { ...rows[1], body_html: '<p>Ny text.</p>' }, { ...rows[2], published: false }];
    const s = await migrateGuides({ cma: space.cma, rows: andrade });
    expect(s).toEqual({ created: 0, updated: 1, unchanged: 2, published: 1, unpublished: 1, drafts: 2 });
    expect(space.entries.get('guide-2').fields.ingress).toEqual({ sv: 'Ny text.' });
    expect(space.entries.get('guide-3').sys.publishedVersion).toBeUndefined();
  });
});
