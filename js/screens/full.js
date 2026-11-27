// [10] Plná verze: the closing "what you get" screen.
import { h, screenHead, MARK_DRAFT_PATH } from '../ui.js';
import { BUY_URL, SPECAI_URL, DEMO_NOTE, LIMITS } from '../config.js';

// Each flow: nodes in order. demo:true = part of this demo, otherwise only in the full version.
const FLOWS = [
  {
    title: 'Lidé a směny',
    nodes: [
      { t: 'Účty zaměstnanců', demo: false },
      { t: 'Dostupnosti z telefonu', demo: false },
      { t: 'Rozpis podle zákoníku práce', demo: false },
      { t: 'Osobní kalendáře', demo: false },
      { t: 'Docházka', demo: true },
      { t: 'Podklady pro mzdy', demo: false },
    ],
  },
  {
    title: 'Nápoje a jídlo',
    nodes: [
      { t: 'Suroviny', demo: true },
      { t: 'Receptury', demo: true },
      { t: 'Ceny a marže', demo: true },
      { t: 'Alergeny z receptur', demo: false },
      { t: 'Menu a kartičky ve vaší grafice', demo: false },
    ],
  },
  {
    title: 'Nákup',
    nodes: [
      { t: 'Nákupní seznam', demo: true },
      { t: 'Sdílený pro celý tým', demo: false },
      { t: 'Sklad a minimální zásoby', demo: false },
      { t: 'Objednávka dodavateli', demo: false },
    ],
  },
];

// Same steps as specai.cz, section [08] "Jak to probíhá".
const STEPS = [
  ['Audit zdržovačů', 'Zdarma, 30 minut. Sepíšeme, co vás zdržuje a kolik vás to stojí. Přehled vám zůstane, i když nic nekoupíte.'],
  ['Ukázka', 'Do pár dnů vám ukážeme funkční návrh na vašem skutečném případu.'],
  ['Pilot', 'Měsíc to zkoušíte v ostrém provozu. Na konci porovnáme, kolik času jste opravdu ušetřili.'],
  ['Provoz', 'Systém běží, my ho udržujeme a vylepšujeme.'],
];

const COMPARE = [
  ['Kde jsou data', 'Jen ve vašem prohlížeči', 'Bezpečně v cloudu v EU, automatické zálohy'],
  ['Kolik lidí', `Nejvýš ${LIMITS.people}`, 'Bez limitu, víc provozoven'],
  ['Účty pro zaměstnance', '—', 'Každý má vlastní přihlášení a vidí své směny a hodiny'],
  ['Dostupnosti', 'Zadává vedoucí za všechny', 'Každý zadá sám ze svého telefonu, žádosti o volno'],
  ['Rozpis směn', 'Návrh podle dostupností', 'Hlídá zákoník práce, krátký a dlouhý týden, fond pracovní doby, dohodáře'],
  ['Kalendář', 'Ruční stažení souboru .ics', 'Směny se každému samy propíšou do telefonu'],
  ['Docházka', 'Ruční zápis vedoucím', 'Z vlastního telefonu, příplatky, podklady pro mzdy'],
  ['Kalkulačka', 'Marže nápojů', 'Hlídání marže celého menu, přepočet ceníku'],
  ['Alergeny', 'Kartičky v grafice SpecAI', 'Ve vaší grafice, automaticky z receptur, menu v dalších jazycích'],
  ['Nákup', 'Seznam v jednom telefonu', 'Sdílený seznam, sklad, objednávky dodavatelům'],
  ['Propojení', 'Každý modul zvlášť', 'Propojený ekosystém: jedna změna se propíše všude'],
];

/** Draft mark → approved mark, one symmetric SVG (same size, same gaps, arrow on the axis). */
function transition() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 136 38');
  svg.setAttribute('class', 'full-transition');
  svg.setAttribute('aria-hidden', 'true');
  const corners = 'M2 12V2h10M26 2h10v10M36 26v10H26M12 36H2V26';
  const add = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    svg.append(el);
  };
  // left: draft (dashed square)
  add('path', { d: corners, class: 'mark-corners' });
  add('path', { d: MARK_DRAFT_PATH, class: 'mark-draft' });
  // arrow, centred between the two marks (38 … 98, axis y = 19)
  add('path', { d: 'M57 19h22M73 13l6 6-6 6', class: 'full-transition-arrow' });
  // right: approved (solid square), mirrored position
  add('path', { d: corners, class: 'mark-corners', transform: 'translate(98 0)' });
  add('rect', { x: 111, y: 13, width: 12, height: 12, class: 'mark-square' });
  return svg;
}

export function render() {
  return h(
    'div',
    { class: 'stack full' },
    screenHead(10, 'Plná verze', 'Z ukázky na systém pro celý tým', null),
    h(
      'section',
      { class: 'full-hero' },
      transition(),
      h(
        'div',
        null,
        h('p', { class: 'full-lead' }, 'Tuhle ukázku máte v jednom telefonu. Plnou verzi má', h('br'), h('span', { class: 'hl' }, 'celý tým, propojenou a podle zákona.')),
        h('p', { class: 'muted' }, 'Stavím ji na míru vašemu provozu: vaše směny, vaše pravidla, vaše grafika. Nic z toho, co jste si tu vyzkoušeli, nezahodíte.'),
        h('button', { type: 'button', class: 'btn btn-ghost full-jump', onclick: () => document.getElementById('jak-zacit')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, 'Jak to probíhá ↓'),
      ),
    ),

    h(
      'section',
      { class: 'stack', aria: { labelledby: 'eco-h' } },
      h('p', { class: 'label' }, '// Propojený ekosystém'),
      h('h2', { class: 'h-section', id: 'eco-h' }, 'Jedna změna se propíše všude'),
      h('p', { class: 'lead' }, 'V ukázce je každý modul samostatně. V plné verzi na sebe navazují: schválená směna se objeví v kalendáři zaměstnance, odpracované hodiny jdou rovnou do podkladů pro mzdy a změna receptury přepíše cenu i alergeny v menu.'),
      h('div', { class: 'eco-legend' }, h('span', { class: 'eco-node in-demo' }, 'V ukázce'), h('span', { class: 'eco-node' }, 'Jen v plné verzi')),
      h(
        'div',
        { class: 'eco' },
        FLOWS.map((f) =>
          h(
            'div',
            { class: 'eco-flow' },
            h('h3', { class: 'eco-title' }, f.title),
            h(
              'ol',
              { class: 'eco-nodes' },
              f.nodes.map((n) => h('li', { class: ['eco-node', n.demo && 'in-demo'] }, n.t, h('span', { class: 'sr-only' }, n.demo ? ' (v ukázce)' : ' (jen v plné verzi)'))),
            ),
          ),
        ),
      ),
      h('p', { class: 'eco-hub' }, h('strong', null, 'Uprostřed všeho jsou účty pro zaměstnance. '), 'Každý vidí jen to své: barista své směny a hodiny, vedoucí celý provoz, účetní podklady pro mzdy.'),
    ),

    h(
      'section',
      { class: 'stack', aria: { labelledby: 'cmp-h' } },
      h('p', { class: 'label' }, '// Ukázka × plná verze'),
      h('h2', { class: 'h-section', id: 'cmp-h' }, 'Co přesně dostanete navíc'),
      h(
        'div',
        { class: 'table-wrap' },
        h(
          'table',
          { class: 'cmp' },
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, ''), h('th', { scope: 'col' }, 'Ukázka zdarma'), h('th', { scope: 'col', class: 'cmp-full' }, 'Plná verze'))),
          h('tbody', null, COMPARE.map(([k, a, b]) => h('tr', null, h('th', { scope: 'row' }, k), h('td', { class: 'muted', data: { l: 'Ukázka' } }, a), h('td', { class: 'cmp-full', data: { l: 'Plná verze' } }, b)))),
        ),
      ),
    ),

    h(
      'section',
      { class: 'full-close', id: 'jak-zacit', tabindex: '-1', aria: { labelledby: 'start-h' } },
      h('p', { class: 'label' }, '// Jak to probíhá'),
      h('h2', { class: 'h-section', id: 'start-h' }, 'Od schůzky k fungujícímu systému'),
      h(
        'ol',
        { class: 'steps' },
        STEPS.map(([t, d], i) => h('li', { class: 'step' }, h('p', { class: 'label' }, `[${String(i + 1).padStart(2, '0')}]`), h('h3', { class: 'h-card' }, t), h('p', { class: 'muted small' }, d))),
      ),
      h('div', { class: 'row', style: { 'margin-top': '24px' } }, h('a', { class: 'btn btn-primary', href: BUY_URL, target: '_blank', rel: 'noopener' }, 'Chci plnou verzi →')),
      h('p', { class: 'small faint', style: { 'margin-top': '16px' } }, DEMO_NOTE + '. ', h('a', { href: SPECAI_URL, target: '_blank', rel: 'noopener' }, 'specai.cz')),
    ),
  );
}
