// M9: guidernas body_html → Contentfuls rich text. Används av scripts/cms-migrate-guides.mjs.
//
// Ren funktion, inga beroenden och inget nät: HTML-sträng in, rich text-dokument ut. Redaktionens
// HTML är liten och förutsägbar (se bodyHtml() i db/seed.js): <h2>, <h3>, <p>, <ul><li>, <em>,
// ibland <strong> och <a>. Därför räcker en egen liten tolk – ingen HTML-parser som beroende.
//
// Rich text-modellen som innehållstypen Guide tillåter (och som det här ger):
//   document → paragraph | heading-2 | heading-3 | unordered-list
//   unordered-list → list-item → paragraph
//   paragraph/heading → text | hyperlink (data.uri) → text
//   text.marks: bold, italic
// Okända taggar: texten behålls som vanlig text i ett stycke. Ingen text försvinner i tysthet.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decodeEntities = (s) =>
  s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (hel, kod) => {
    if (kod[0] === '#') {
      const n = kod[1] === 'x' || kod[1] === 'X' ? parseInt(kod.slice(2), 16) : parseInt(kod.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : hel;
    }
    return ENTITIES[kod.toLowerCase()] ?? hel;
  });

// HTML → en lista av { type: 'text', value } och { type: 'open'|'close', tag, attrs }.
// Kommentarer och <!doctype> hoppas över. En ensam '<' som inte inleder en tagg är text.
const tokenize = (html) => {
  const tokens = [];
  const re = /<!--[\s\S]*?-->|<![^>]*>|<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
  let last = 0;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (m.index > last) tokens.push({ type: 'text', value: html.slice(last, m.index) });
    last = re.lastIndex;
    if (!m[1]) continue; // kommentar eller doctype
    const tag = m[1].toLowerCase();
    if (m[0][1] === '/') tokens.push({ type: 'close', tag });
    else tokens.push({ type: 'open', tag, attrs: m[2] ?? '', selfClosing: /\/\s*$/.test(m[2] ?? '') });
  }
  if (last < html.length) tokens.push({ type: 'text', value: html.slice(last) });
  return tokens;
};

const attr = (attrs, name) => {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(attrs);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '').trim() : null;
};

const HEADINGS = { h2: 'heading-2', h3: 'heading-3' };
const BOLD = new Set(['strong', 'b']);
const ITALIC = new Set(['em', 'i']);
const LISTS = new Set(['ul', 'ol']); // ol blir också en punktlista – numrerade listor är inte tillåtna i Guide
// Taggar som bryter stycket (texten i dem blir eget stycke) men som inte har någon egen nod.
const BLOCK_BREAKS = new Set([
  'p', 'div', 'section', 'article', 'header', 'footer', 'aside', 'main', 'blockquote', 'pre', 'figure',
  'figcaption', 'table', 'thead', 'tbody', 'tr', 'td', 'th', 'h1', 'h4', 'h5', 'h6', 'hr', 'dl', 'dt', 'dd',
]);

const textNode = (value, run) => ({
  nodeType: 'text',
  value,
  marks: [...(run.bold ? [{ type: 'bold' }] : []), ...(run.italic ? [{ type: 'italic' }] : [])],
  data: {},
});

// Textbitar (med fet/kursiv/länk) → inline-noder. Blanksteg slås ihop till ett, även över
// gränsen mellan två bitar, och tas bort i början och slutet av blocket. Intilliggande bitar med
// samma utseende slås ihop, och bitar med samma länk hamnar i samma hyperlink-nod.
const inlineNodes = (runs) => {
  const cleaned = [];
  let prevSpace = true; // true = ta bort blanksteg i början av blocket
  for (const run of runs) {
    let value = '';
    for (const ch of run.value) {
      if (/\s/.test(ch)) {
        if (!prevSpace) value += ' ';
        prevSpace = true;
      } else {
        value += ch;
        prevSpace = false;
      }
    }
    if (!value) continue;
    const prev = cleaned.at(-1);
    if (prev && prev.bold === run.bold && prev.italic === run.italic && prev.href === run.href) prev.value += value;
    else cleaned.push({ ...run, value });
  }
  // Blanksteg i slutet av blocket bort.
  while (cleaned.length) {
    const lastRun = cleaned.at(-1);
    lastRun.value = lastRun.value.replace(/\s+$/, '');
    if (lastRun.value) break;
    cleaned.pop();
  }

  const nodes = [];
  for (const run of cleaned) {
    const node = textNode(run.value, run);
    if (!run.href) {
      nodes.push(node);
      continue;
    }
    const prev = nodes.at(-1);
    if (prev?.nodeType === 'hyperlink' && prev.data.uri === run.href) prev.content.push(node);
    else nodes.push({ nodeType: 'hyperlink', data: { uri: run.href }, content: [node] });
  }
  // Contentful vill att ett stycke börjar och slutar med en textnod (även tom) runt en länk.
  if (nodes.length && nodes[0].nodeType === 'hyperlink') nodes.unshift(textNode('', {}));
  if (nodes.length && nodes.at(-1).nodeType === 'hyperlink') nodes.push(textNode('', {}));
  return nodes;
};

const hasText = (nodes) =>
  nodes.some((n) => (n.nodeType === 'text' ? n.value.trim() !== '' : hasText(n.content ?? [])));

/**
 * HTML (guides.body_html) → Contentful rich text-dokument.
 * @param {string} html
 * @returns {{ nodeType: 'document', data: {}, content: any[] }}
 */
export const htmlToRichText = (html) => {
  const content = [];
  let block = null; // { nodeType: 'paragraph'|'heading-2'|'heading-3', runs: [] }
  let list = null; // { nodeType: 'unordered-list', items: runs[][] } – items är list-item-styckenas textbitar
  let item = null; // textbitarna i list-item som pågår
  let bold = 0;
  let italic = 0;
  let listDepth = 0; // hur många <ul>/<ol> som är öppna
  const links = []; // stack av href (null = <a> utan användbar adress – texten behålls utan länk)

  const flushBlock = () => {
    if (!block) return;
    const nodes = inlineNodes(block.runs);
    if (hasText(nodes)) content.push({ nodeType: block.nodeType, data: {}, content: nodes });
    block = null;
  };
  const flushItem = () => {
    if (!item) return;
    const nodes = inlineNodes(item);
    if (hasText(nodes)) list.items.push(nodes);
    item = null;
  };
  const flushList = () => {
    if (!list) return;
    flushItem();
    if (list.items.length) {
      content.push({
        nodeType: 'unordered-list',
        data: {},
        content: list.items.map((nodes) => ({
          nodeType: 'list-item',
          data: {},
          content: [{ nodeType: 'paragraph', data: {}, content: nodes }],
        })),
      });
    }
    list = null;
  };
  // Var ska text hamna just nu? I list-item om en pågår, annars i blocket (som skapas vid behov).
  const target = () => {
    if (list) {
      if (!item) item = [];
      return item;
    }
    if (!block) block = { nodeType: 'paragraph', runs: [] };
    return block.runs;
  };
  const push = (value) => target().push({ value, bold: bold > 0, italic: italic > 0, href: links.at(-1) ?? null });

  for (const tok of tokenize(html ?? '')) {
    if (tok.type === 'text') {
      push(decodeEntities(tok.value));
      continue;
    }
    const { tag } = tok;
    if (tok.type === 'open') {
      if (HEADINGS[tag]) {
        flushList();
        listDepth = 0;
        flushBlock();
        block = { nodeType: HEADINGS[tag], runs: [] };
      } else if (LISTS.has(tag)) {
        // Nästlade listor plattas ut till samma lista, som stängs när den yttersta </ul> kommer.
        if (!list) {
          flushBlock();
          list = { items: [] };
        } else flushItem();
        listDepth++;
      } else if (tag === 'li') {
        if (!list) {
          flushBlock();
          list = { items: [] };
        }
        flushItem();
        item = [];
      } else if (BLOCK_BREAKS.has(tag)) {
        // En <li> utan <ul> runt sig öppnar en lista som stängs vid nästa block.
        if (list && listDepth === 0) flushList();
        if (list) flushItem();
        else flushBlock();
      } else if (BOLD.has(tag)) bold++;
      else if (ITALIC.has(tag)) italic++;
      else if (tag === 'a' && !tok.selfClosing) links.push(attr(tok.attrs, 'href') || null);
      else if (tag === 'br') push(' '); // radbrytning blir blanksteg – stycken är modellens enda radbrytning
      // Övriga taggar (span, u, code …) ignoreras – texten i dem flyter med som vanlig text.
    } else {
      if (HEADINGS[tag]) flushBlock();
      else if (LISTS.has(tag)) {
        flushItem();
        listDepth = Math.max(0, listDepth - 1);
        if (listDepth === 0) flushList();
      } else if (tag === 'li') flushItem();
      else if (BLOCK_BREAKS.has(tag)) {
        if (list) flushItem();
        else flushBlock();
      } else if (BOLD.has(tag)) bold = Math.max(0, bold - 1);
      else if (ITALIC.has(tag)) italic = Math.max(0, italic - 1);
      else if (tag === 'a') links.pop();
    }
  }
  flushList();
  flushBlock();
  return { nodeType: 'document', data: {}, content };
};
