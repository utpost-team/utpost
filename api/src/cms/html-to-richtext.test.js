import { describe, it, expect } from 'vitest';
import { htmlToRichText, decodeEntities } from './html-to-richtext.js';

// Enhetstester för omvandlingen body_html → rich text (M9 steg 4). Rena funktioner – ingen databas, inget nät.
const text = (value, marks = []) => ({ nodeType: 'text', value, marks: marks.map((type) => ({ type })), data: {} });
const block = (nodeType) => (...content) => ({ nodeType, data: {}, content });
const p = block('paragraph');
const h2 = block('heading-2');
const h3 = block('heading-3');
const ul = (...items) => ({
  nodeType: 'unordered-list',
  data: {},
  content: items.map((i) => ({ nodeType: 'list-item', data: {}, content: [p(...i)] })),
});
const link = (uri, ...content) => ({ nodeType: 'hyperlink', data: { uri }, content });
const doc = (...content) => ({ nodeType: 'document', data: {}, content });

// Samma HTML som bodyHtml() i db/seed.js skapar.
const seedHtml = `
<h2>Om Norra Myrleden 7</h2>
<p>En av de mest omtyckta lederna i Jämtland. Passar bra från maj till oktober.</p>
<h3>Så tar du dig hit</h3>
<p>Buss 123 från centralorten, cirka 45 minuter. Parkering finns vid leden.</p>
<h3>Bra att veta</h3>
<ul><li>Vindskydd vid halva sträckan</li><li>Ingen service utmed leden</li><li>Mobiltäckning delvis</li></ul>
<p><em>Senast granskad av redaktionen.</em></p>`.trim();

describe('htmlToRichText', () => {
  it('seedens HTML blir rubriker, stycken, punktlista och kursiv text', () => {
    expect(htmlToRichText(seedHtml)).toEqual(
      doc(
        h2(text('Om Norra Myrleden 7')),
        p(text('En av de mest omtyckta lederna i Jämtland. Passar bra från maj till oktober.')),
        h3(text('Så tar du dig hit')),
        p(text('Buss 123 från centralorten, cirka 45 minuter. Parkering finns vid leden.')),
        h3(text('Bra att veta')),
        ul([text('Vindskydd vid halva sträckan')], [text('Ingen service utmed leden')], [text('Mobiltäckning delvis')]),
        p(text('Senast granskad av redaktionen.', ['italic'])),
      ),
    );
  });

  it('fet, kursiv och båda på en gång blir märken', () => {
    expect(htmlToRichText('<p>Vanlig <strong>fet <em>båda</em></strong> <b>b</b> <i>i</i></p>')).toEqual(
      doc(
        p(
          text('Vanlig '),
          text('fet ', ['bold']),
          text('båda', ['bold', 'italic']),
          text(' '),
          text('b', ['bold']),
          text(' '),
          text('i', ['italic']),
        ),
      ),
    );
  });

  it('länkar blir hyperlink med data.uri, omgivna av textnoder', () => {
    expect(htmlToRichText('<p>Se <a href="https://example.se/karta">kartan</a>.</p>')).toEqual(
      doc(p(text('Se '), link('https://example.se/karta', text('kartan')), text('.'))),
    );
    // Länk först och sist i stycket: Contentful vill ha (tomma) textnoder runt den.
    expect(htmlToRichText("<p><a href='https://a.se'>a</a></p>")).toEqual(
      doc(p(text(''), link('https://a.se', text('a')), text(''))),
    );
  });

  it('en länk utan href behåller sin text, utan länk', () => {
    expect(htmlToRichText('<p>Hej <a name="x">där</a></p>')).toEqual(doc(p(text('Hej där'))));
  });

  it('okända taggar tappar aldrig texten', () => {
    expect(htmlToRichText('<div>Löst <span class="x">i en span</span></div><h4>Liten rubrik</h4><blockquote>Citat</blockquote>')).toEqual(
      doc(p(text('Löst i en span')), p(text('Liten rubrik')), p(text('Citat'))),
    );
  });

  it('text utan taggar blir ett stycke', () => {
    expect(htmlToRichText('  Bara text\n  på två rader ')).toEqual(doc(p(text('Bara text på två rader'))));
  });

  it('numrerade och nästlade listor blir en platt punktlista', () => {
    expect(htmlToRichText('<ol><li>Ett<ul><li>Ett a</li></ul></li><li>Två</li></ol><p>Efter</p>')).toEqual(
      doc(ul([text('Ett')], [text('Ett a')], [text('Två')]), p(text('Efter'))),
    );
  });

  it('<p> inne i <li> ger en listpunkt, inte ett stycke utanför listan', () => {
    expect(htmlToRichText('<ul><li><p>Punkt</p></li></ul>')).toEqual(doc(ul([text('Punkt')])));
  });

  it('entiteter avkodas, <br> blir blanksteg och tomma block försvinner', () => {
    expect(htmlToRichText('<p>Fika &amp; vila&nbsp;&#8211; 5&lt;6<br/>ny rad</p><p>   </p><h2></h2>')).toEqual(
      doc(p(text('Fika & vila – 5<6 ny rad'))),
    );
  });

  it('kommentarer hoppas över och tom eller saknad HTML ger ett tomt dokument', () => {
    expect(htmlToRichText('<!-- dold --><p>Synlig</p>')).toEqual(doc(p(text('Synlig'))));
    expect(htmlToRichText('')).toEqual(doc());
    expect(htmlToRichText(undefined)).toEqual(doc());
  });

  it('ger bara nodtyper och märken som innehållstypen Guide tillåter', () => {
    const tillatna = new Set(['document', 'paragraph', 'heading-2', 'heading-3', 'unordered-list', 'list-item', 'hyperlink', 'text']);
    const walk = (node) => {
      expect(tillatna.has(node.nodeType)).toBe(true);
      for (const m of node.marks ?? []) expect(['bold', 'italic']).toContain(m.type);
      (node.content ?? []).forEach(walk);
    };
    walk(htmlToRichText(`${seedHtml}<ol><li><strong>x</strong></li></ol><table><tr><td>cell</td></tr></table><u>u</u>`));
  });
});

describe('decodeEntities', () => {
  it('avkodar namngivna, decimala och hexadecimala entiteter och lämnar okända orörda', () => {
    expect(decodeEntities('&quot;&#39;&#x41;&okänd;&amp;amp;')).toBe(`"'A&okänd;&amp;`);
  });
});
