import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { config } from '../config.js';
import { toParagraphs, toBlocks, publishedNotices, publishedGuides, previewNotices, clearCmsCache } from './contentful.js';

// Enhetstester för CMS-lagret (M9). Contentful anropas aldrig: fetch byts mot en funktion som
// svarar med det Contentful skulle ha svarat. Så går testerna i pipelinen utan nycklar och
// utan nät – och vi testar VÅR kod (omformningen, cachen, felhanteringen), inte deras tjänst.
const text = (value, marks = []) => ({ nodeType: 'text', value, marks: marks.map((type) => ({ type })), data: {} });
const paragraph = (...content) => ({ nodeType: 'paragraph', data: {}, content });
const document = (...content) => ({ nodeType: 'document', data: {}, content });
const entry = (id, fields) => ({ sys: { id, updatedAt: '2026-11-18T08:00:00Z' }, fields });

const avstangd = entry('n1', {
  rubrik: 'Leden är avstängd',
  niva: 'varning',
  guideSlug: 'norra-myrleden-7',
  text: document(paragraph(text('Bron vid '), text('Storforsen', ['bold']), text(' lagas.'))),
});
const valkommen = entry('n2', { rubrik: 'Välkommen', niva: 'info', text: document(paragraph(text('Hej!'))) });

// Svarar som Contentful: { items: [...] }. svar kan vara en lista eller en funktion av adressen.
const fakeContentful = (svar) =>
  vi.fn(async (url) => ({
    ok: true,
    status: 200,
    json: async () => ({ items: typeof svar === 'function' ? svar(String(url)) : svar }),
  }));

beforeEach(() => {
  Object.assign(config, { cmsSpaceId: 'space1', cmsDeliveryToken: 'delivery-nyckel', cmsPreviewToken: 'preview-nyckel' });
  clearCmsCache();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('rich text → stycken av textbitar', () => {
  it('ett stycke med fet text blir textbitar med märken', () => {
    expect(toParagraphs(avstangd.fields.text)).toEqual([
      {
        runs: [
          { text: 'Bron vid ', bold: false, italic: false, href: null },
          { text: 'Storforsen', bold: true, italic: false, href: null },
          { text: ' lagas.', bold: false, italic: false, href: null },
        ],
      },
    ]);
  });

  it('en länk blir en textbit med href – men bara till http(s) eller en sida hos oss', () => {
    const lank = (uri) => ({ nodeType: 'hyperlink', data: { uri }, content: [text('läs mer')] });
    const hrefs = toParagraphs(
      document(paragraph(lank('https://utpost.se/leder'), lank('/guider/norra-myrleden-7'), lank('javascript:alert(1)'))),
    )[0].runs.map((run) => run.href);
    expect(hrefs).toEqual(['https://utpost.se/leder', '/guider/norra-myrleden-7', null]);
  });

  it('blocktyper vi inte renderar hoppas över, och ett tomt fält ger inga stycken', () => {
    const rubrik = { nodeType: 'heading-2', data: {}, content: [text('Rubrik')] };
    expect(toParagraphs(document(rubrik, paragraph(text('Stycke'))))).toHaveLength(1);
    expect(toParagraphs(undefined)).toEqual([]);
  });
});

describe('rich text → block (guidens text)', () => {
  const heading = (level, ...content) => ({ nodeType: `heading-${level}`, data: {}, content });
  const item = (...content) => ({ nodeType: 'list-item', data: {}, content });
  const list = (...content) => ({ nodeType: 'unordered-list', data: {}, content });
  const plain = (value) => ({ text: value, bold: false, italic: false, href: null });

  it('rubriker, stycken och punktlistor blir block med kind – inte HTML', () => {
    const blocks = toBlocks(
      document(
        heading(2, text('Leden')),
        paragraph(text('Börja vid '), text('stugan', ['italic'])),
        heading(3, text('Packlista')),
        list(item(paragraph(text('Karta'))), item(paragraph(text('Kompass', ['bold'])))),
      ),
    );
    expect(blocks).toEqual([
      { kind: 'heading', level: 2, runs: [plain('Leden')], items: [] },
      { kind: 'paragraph', level: null, runs: [plain('Börja vid '), { ...plain('stugan'), italic: true }], items: [] },
      { kind: 'heading', level: 3, runs: [plain('Packlista')], items: [] },
      { kind: 'list', level: null, runs: [], items: [{ runs: [plain('Karta')] }, { runs: [{ ...plain('Kompass'), bold: true }] }] },
    ]);
  });

  it('länkar får bara säkra adresser, och okända eller tomma noder hoppas över', () => {
    const lank = (uri) => ({ nodeType: 'hyperlink', data: { uri }, content: [text('här')] });
    const blocks = toBlocks(
      document(
        { nodeType: 'embedded-asset-block', data: {}, content: [] },
        paragraph(lank('javascript:alert(1)'), lank('https://utpost.se')),
        paragraph(text('')),
        heading(4, text('Okänd nivå')),
        list(),
      ),
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0].runs.map((run) => run.href)).toEqual([null, 'https://utpost.se']);
    expect(toBlocks(undefined)).toEqual([]);
  });
});

describe('publicerade guidetexter', () => {
  const kebnekaise = entry('guide-1', { guideId: 1, ingress: 'Sveriges tak', text: document(paragraph(text('Upp på toppen.'))) });
  const helags = entry('guide-2', { guideId: 2, ingress: 'Fjällets drottning' });

  it('hämtas i ETT anrop och kan slås upp på guidens id i Postgres', async () => {
    const fetch = fakeContentful([kebnekaise, helags]);
    vi.stubGlobal('fetch', fetch);

    const guides = await publishedGuides();

    expect(guides.get(1)).toEqual({
      guideId: 1,
      ingress: 'Sveriges tak',
      body: [{ kind: 'paragraph', level: null, runs: [{ text: 'Upp på toppen.', bold: false, italic: false, href: null }], items: [] }],
    });
    expect(guides.get(2).body).toEqual([]);
    expect(fetch.mock.calls[0][0]).toContain('content_type=guide');
    expect(fetch.mock.calls[0][0]).toContain('limit=100');
  });

  it('40 frågor på samma gång (guidelistan) och en till efteråt kostar ett anrop – tills webhooken tömmer cachen', async () => {
    const fetch = fakeContentful([kebnekaise]);
    vi.stubGlobal('fetch', fetch);
    await Promise.all(Array.from({ length: 40 }, () => publishedGuides()));
    await publishedGuides();
    expect(fetch).toHaveBeenCalledTimes(1);

    clearCmsCache();
    await publishedGuides();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('CMS:et nere eller avstängt: inga texter, inget fel', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
    expect((await publishedGuides()).size).toBe(0);

    clearCmsCache();
    Object.assign(config, { cmsSpaceId: '', cmsDeliveryToken: '' });
    const fetch = fakeContentful([kebnekaise]);
    vi.stubGlobal('fetch', fetch);
    expect((await publishedGuides()).size).toBe(0);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('publicerade notiser', () => {
  it('hämtas från delivery-API:et med nyckeln i en header, och formas om till schemat', async () => {
    const fetch = fakeContentful([avstangd, valkommen]);
    vi.stubGlobal('fetch', fetch);

    const notices = await publishedNotices();

    expect(notices.map((n) => [n.id, n.title, n.level, n.guideSlug, n.status])).toEqual([
      ['n1', 'Leden är avstängd', 'varning', 'norra-myrleden-7', 'published'],
      ['n2', 'Välkommen', 'info', null, 'published'],
    ]);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toContain('https://cdn.contentful.com/spaces/space1/environments/master/entries?content_type=notis');
    expect(url).not.toContain('delivery-nyckel');
    expect(options.headers.Authorization).toBe('Bearer delivery-nyckel');
  });

  it('cachas: två frågor i rad kostar ett anrop till Contentful', async () => {
    const fetch = fakeContentful([valkommen]);
    vi.stubGlobal('fetch', fetch);
    await publishedNotices();
    await publishedNotices();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('40 frågor på samma gång med kall cache delar på ett anrop (en lista med guider och deras notiser)', async () => {
    const fetch = fakeContentful([avstangd]);
    vi.stubGlobal('fetch', fetch);
    const svar = await Promise.all(Array.from({ length: 40 }, () => publishedNotices()));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(svar.every((notices) => notices.length === 1)).toBe(true);
  });

  it('är CMS:et nere svarar vi med det senast hämtade, eller en tom lista – aldrig ett fel', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const nere = vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) }));
    vi.stubGlobal('fetch', nere);
    expect(await publishedNotices()).toEqual([]);

    vi.stubGlobal('fetch', fakeContentful([valkommen]));
    expect(await publishedNotices()).toHaveLength(1);
    config.cmsCacheSeconds = 0; // cachen har gått ut …
    vi.stubGlobal('fetch', nere);
    expect(await publishedNotices()).toHaveLength(1); // … men det gamla svaret är bättre än inget
    config.cmsCacheSeconds = 60;
  });

  it('utan space och nyckel är CMS:et avstängt: tom lista, inget anrop', async () => {
    Object.assign(config, { cmsSpaceId: '', cmsDeliveryToken: '' });
    const fetch = fakeContentful([valkommen]);
    vi.stubGlobal('fetch', fetch);
    expect(await publishedNotices()).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('förhandsgranskningen', () => {
  it('hämtar från preview-API:et med preview-nyckeln och säger vad som är utkast och vad som är ändrat', async () => {
    const utkast = entry('n3', { rubrik: 'Ny led i vår', niva: 'info' }); // aldrig publicerad, och utan text än
    const andrad = entry('n2', { ...valkommen.fields, rubrik: 'Välkommen tillbaka' }); // publicerad, sedan ändrad
    const fetch = fakeContentful((url) => (url.startsWith('https://preview.contentful.com') ? [avstangd, andrad, utkast] : [avstangd, valkommen]));
    vi.stubGlobal('fetch', fetch);

    const notices = await previewNotices();

    expect(notices.map((n) => [n.id, n.status])).toEqual([
      ['n1', 'published'],
      ['n2', 'changed'],
      ['n3', 'draft'],
    ]);
    expect(notices[2].body).toEqual([]);
    const preview = fetch.mock.calls.find(([url]) => url.startsWith('https://preview.contentful.com'));
    expect(preview[1].headers.Authorization).toBe('Bearer preview-nyckel');
  });
});
