// [06] Kalkulačka ceny nápoje: ingredients, recipes, margin ⇄ price, VAT toggle.
import { h, btn, iconBtn, screenHead, card, fmtCZK, fmtPct, fmtNum, confirmDialog, download, printPage, printHeader } from '../ui.js';
import { getState, update, uid, uiGet, uiSet } from '../store.js';
import { unitCost, evaluateDrink, sortByMargin } from '../lib/pricing.js';
import { toCSV, num } from '../lib/csv.js';

const UNITS = [
  { id: 'g', label: 'g' },
  { id: 'ml', label: 'ml' },
  { id: 'ks', label: 'ks' },
];
const openDrinks = new Set();

export function render({ rerender }) {
  const s = getState();
  const sortDir = uiGet('priceSort', 'desc');

  const setIng = (id, patch) => update((st) => Object.assign(st.ingredients.find((x) => x.id === id), patch));
  const setDrink = (id, fn) => update((st) => fn(st.drinks.find((x) => x.id === id)));

  // ── ingredients
  const ingCard = card(
    h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Suroviny'), btn('Přidat surovinu', () => update((st) => st.ingredients.push({ id: uid('i'), name: 'Nová surovina', unit: 'g', packSize: 1000, packPrice: 0 })), { small: true, icon: 'plus' })),
    h('p', { class: 'small muted' }, 'Cena za balení bez DPH. Z ní spočítám cenu za gram, mililitr nebo kus.'),
    s.ingredients.length
      ? s.ingredients.map((i) => {
          const u = unitCost(i);
          return h(
            'div',
            { class: 'ing-row' },
            h('input', { id: `ing-name-${i.id}`, class: 'input input-sm', type: 'text', value: i.name, maxlength: '60', aria: { label: 'Název suroviny' }, onchange: (e) => setIng(i.id, { name: e.target.value.trim() || i.name }) }),
            h(
              'div',
              { class: 'inl' },
              h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Balení'), h('input', { id: `ing-size-${i.id}`, class: 'input input-sm num', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: i.packSize, onchange: (e) => setIng(i.id, { packSize: Number(e.target.value) }) })),
              h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Jednotka'), h('select', { id: `ing-unit-${i.id}`, class: 'input input-sm', onchange: (e) => setIng(i.id, { unit: e.target.value }) }, UNITS.map((un) => h('option', { value: un.id, selected: i.unit === un.id }, un.label)))),
              h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Cena (Kč)'), h('input', { id: `ing-price-${i.id}`, class: 'input input-sm num', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: i.packPrice, onchange: (e) => setIng(i.id, { packPrice: Number(e.target.value) }) })),
              iconBtn('trash', `Smazat surovinu ${i.name}`, async () => {
                if (await confirmDialog({ title: `Smazat ${i.name}?`, text: 'Zmizí i z receptur.', confirmLabel: 'Smazat', danger: true }))
                  update((st) => {
                    st.ingredients = st.ingredients.filter((x) => x.id !== i.id);
                    st.drinks.forEach((d) => (d.items = d.items.filter((it) => it.ingredientId !== i.id)));
                  });
              }, { small: true, danger: true }),
            ),
            h('p', { class: 'hint', style: { 'grid-column': '1 / -1' } }, u === null ? 'Zadejte velikost balení.' : `${fmtNum(Math.round(u * 1000) / 1000)} Kč / ${i.unit}`),
          );
        })
      : h('p', { class: 'empty' }, 'Zatím žádné suroviny.'),
  );

  // ── drinks
  const drinkCards = s.drinks.map((d) => {
    const r = evaluateDrink(d, s.ingredients);
    const det = h(
      'details',
      {
        class: 'card',
        open: openDrinks.has(d.id),
        ontoggle: (e) => (e.target.open ? openDrinks.add(d.id) : openDrinks.delete(d.id)),
      },
      h('summary', { class: 'row-between', style: { cursor: 'pointer' } }, h('strong', null, d.name), h('span', { class: 'row' }, h('span', { class: 'num' }, `náklad ${fmtCZK(r.cost)}`), h('span', { class: ['chip', r.marginPct === null ? 'chip-muted' : r.marginPct < 60 ? 'chip-diff' : 'chip-ok'] }, r.marginPct === null ? 'marže ?' : `marže ${fmtPct(r.marginPct)}`))),
      h(
        'div',
        { class: 'stack', style: { 'margin-top': '16px' } },
        h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Název nápoje'), h('input', { id: `dr-name-${d.id}`, class: 'input', type: 'text', value: d.name, maxlength: '60', onchange: (e) => setDrink(d.id, (x) => (x.name = e.target.value.trim() || x.name)) })),
        h(
          'fieldset',
          null,
          h('legend', null, 'Receptura (na 1 kus)'),
          h(
            'div',
            { class: 'stack' },
            d.items.map((it, idx) => {
              const ing = s.ingredients.find((x) => x.id === it.ingredientId);
              const u = ing ? unitCost(ing) : null;
              return h(
                'div',
                { class: 'recipe-row' },
                h('select', { id: `dr-ing-${d.id}-${idx}`, class: 'input input-sm', aria: { label: 'Surovina' }, onchange: (e) => setDrink(d.id, (x) => (x.items[idx].ingredientId = e.target.value)) }, s.ingredients.map((i) => h('option', { value: i.id, selected: i.id === it.ingredientId }, i.name)), !ing ? h('option', { selected: true, value: it.ingredientId }, 'chybí surovina') : null),
                h('span', { class: 'row', style: { 'flex-wrap': 'nowrap', gap: '4px' } }, h('input', { id: `dr-qty-${d.id}-${idx}`, class: 'input input-sm num', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: it.qty, aria: { label: `Množství (${ing?.unit || ''})` }, onchange: (e) => setDrink(d.id, (x) => (x.items[idx].qty = Number(e.target.value))) }), h('span', { class: 'faint small' }, ing?.unit || '')),
                h('span', { class: 'row', style: { 'flex-wrap': 'nowrap' } }, h('span', { class: 'num small muted' }, u === null ? '—' : fmtCZK(u * Number(it.qty))), iconBtn('x', 'Odebrat surovinu z receptury', () => setDrink(d.id, (x) => x.items.splice(idx, 1)), { small: true })),
              );
            }),
            s.ingredients.length
              ? h('select', { id: `dr-add-${d.id}`, class: 'input input-sm add-sel', aria: { label: 'Přidat surovinu do receptury' }, onchange: (e) => e.target.value && setDrink(d.id, (x) => x.items.push({ ingredientId: e.target.value, qty: 0 })) }, h('option', { value: '' }, '+ přidat surovinu'), s.ingredients.map((i) => h('option', { value: i.id }, i.name)))
              : h('p', { class: 'hint' }, 'Nejdřív přidejte suroviny.'),
          ),
        ),
        h(
          'div',
          { class: 'form-grid' },
          h(
            'div',
            { class: 'field' },
            h('span', { class: 'field-label' }, 'Co zadávám'),
            h('div', { class: 'seg', role: 'group', aria: { label: 'Co zadávám' } }, h('button', { type: 'button', aria: { pressed: d.mode !== 'margin' }, onclick: () => setDrink(d.id, (x) => (x.mode = 'price')) }, 'Prodejní cenu'), h('button', { type: 'button', aria: { pressed: d.mode === 'margin' }, onclick: () => setDrink(d.id, (x) => (x.mode = 'margin')) }, 'Cílovou marži')),
          ),
          h(
            'div',
            { class: 'field' },
            h('span', { class: 'field-label' }, 'Cena'),
            h('div', { class: 'seg', role: 'group', aria: { label: 'Cena s DPH nebo bez DPH' } }, h('button', { type: 'button', aria: { pressed: !d.priceIncludesVat }, onclick: () => setDrink(d.id, (x) => (x.priceIncludesVat = false)) }, 'bez DPH'), h('button', { type: 'button', aria: { pressed: !!d.priceIncludesVat }, onclick: () => setDrink(d.id, (x) => (x.priceIncludesVat = true)) }, 's DPH')),
          ),
          d.mode === 'margin'
            ? h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Cílová marže (%)'), h('input', { id: `dr-margin-${d.id}`, class: 'input num', type: 'number', min: '0', max: '99', step: 'any', inputmode: 'decimal', value: d.targetMarginPct ?? '', onchange: (e) => setDrink(d.id, (x) => (x.targetMarginPct = e.target.value === '' ? null : Number(e.target.value))) }))
            : h('label', { class: 'field' }, h('span', { class: 'field-label' }, `Prodejní cena ${d.priceIncludesVat ? 's DPH' : 'bez DPH'} (Kč)`), h('input', { id: `dr-price-${d.id}`, class: 'input num', type: 'number', min: '0', step: 'any', inputmode: 'decimal', value: d.salePrice ?? '', onchange: (e) => setDrink(d.id, (x) => (x.salePrice = e.target.value === '' ? null : Number(e.target.value))) })),
          h('label', { class: 'field' }, h('span', { class: 'field-label' }, 'Sazba DPH (%)'), h('input', { id: `dr-vat-${d.id}`, class: 'input num', type: 'number', min: '0', max: '99', step: 'any', inputmode: 'decimal', placeholder: 'zadejte sami', value: d.vatRate ?? '', onchange: (e) => setDrink(d.id, (x) => (x.vatRate = e.target.value === '' ? null : Number(e.target.value))) }), h('span', { class: 'hint' }, 'Sazbu si ověřte u účetní, nepředvyplňuji ji.')),
        ),
        r.error ? h('p', { class: 'note', role: 'status' }, r.error) : null,
        h('div', { class: 'result-grid' }, res('Náklad / ks', fmtCZK(r.cost)), res('Cena bez DPH', fmtCZK(r.net)), res('Cena s DPH', r.gross === null ? '—' : fmtCZK(r.gross)), res('Zisk / ks (bez DPH)', fmtCZK(r.profit))),
        r.missing.length ? h('p', { class: 'note' }, 'Některá surovina nemá cenu nebo velikost balení, náklad je neúplný.') : null,
        h('div', { class: 'row' }, btn('Smazat nápoj', async () => {
          if (await confirmDialog({ title: `Smazat ${d.name}?`, confirmLabel: 'Smazat', danger: true })) update((st) => (st.drinks = st.drinks.filter((x) => x.id !== d.id)));
        }, { small: true, danger: true, icon: 'trash' })),
      ),
    );
    return det;
  });

  // ── overview
  const evaluated = s.drinks.map((d) => ({ d, name: d.name, ...evaluateDrink(d, s.ingredients) }));
  const sorted = sortByMargin(evaluated, sortDir);
  const overview = card(
    printHeader(`${s.cafe.name || 'Kavárna'} · Ceny nápojů`, null),
    h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Přehled nápojů'), h('div', { class: 'row no-print' }, btn('CSV', () => exportCSV(sorted), { small: true, icon: 'download' }), btn('Tisk', () => printPage('portrait'), { small: true, icon: 'print' }))),
    sorted.length
      ? h(
          'div',
          { class: 'table-wrap' },
          h(
            'table',
            null,
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                h('th', null, 'Nápoj'),
                h('th', { class: 'r' }, 'Náklad'),
                h('th', { class: 'r' }, 'Bez DPH'),
                h('th', { class: 'r' }, 'S DPH'),
                h('th', { class: 'r', aria: { sort: sortDir === 'asc' ? 'ascending' : 'descending' } }, h('button', { type: 'button', class: 'sort-btn', onclick: () => (uiSet('priceSort', sortDir === 'asc' ? 'desc' : 'asc'), rerender()) }, 'Marže', h('span', { aria: { hidden: 'true' } }, sortDir === 'asc' ? '↑' : '↓'), h('span', { class: 'sr-only' }, sortDir === 'asc' ? ', řazeno vzestupně, kliknutím obrátíte' : ', řazeno sestupně, kliknutím obrátíte'))),
                h('th', { class: 'r' }, 'Zisk / ks'),
              ),
            ),
            h('tbody', null, sorted.map((r) => h('tr', null, h('td', null, r.name), h('td', { class: 'r num' }, fmtCZK(r.cost)), h('td', { class: 'r num' }, fmtCZK(r.net)), h('td', { class: 'r num' }, r.gross === null ? '—' : fmtCZK(r.gross)), h('td', { class: ['r num', r.marginPct !== null && r.marginPct < 60 && 'diff-neg'] }, fmtPct(r.marginPct)), h('td', { class: 'r num' }, fmtCZK(r.profit))))),
          ),
        )
      : h('p', { class: 'empty' }, 'Zatím žádné nápoje.'),
    h('p', { class: 'small faint', style: { 'margin-top': '8px' } }, 'Marže = zisk ÷ prodejní cena bez DPH. Pod 60 % ji zvýrazňuji oranžově.'),
  );

  return h(
    'div',
    { class: 'stack' },
    screenHead(6, 'Kalkulačka ceny', 'Kolik mě stojí nápoj', 'Suroviny × receptura = náklad na kus. Zadáte cenu a dopočítám marži, nebo obráceně.'),
    h('div', { class: 'row no-print' }, btn('Přidat nápoj', () => {
      const id = uid('d');
      openDrinks.add(id);
      update((st) => st.drinks.push({ id, name: 'Nový nápoj', items: [], mode: 'price', salePrice: null, targetMarginPct: null, priceIncludesVat: false, vatRate: null }));
    }, { primary: true, icon: 'plus' })),
    overview,
    h('div', { class: 'grid-2 no-print' }, h('div', { class: 'stack' }, h('h2', { class: 'label' }, `// Nápoje (${s.drinks.length})`), drinkCards.length ? drinkCards : h('p', { class: 'empty' }, 'Přidejte první nápoj.')), ingCard),
  );
}

function res(label, value) {
  return h('div', { class: 'kpi' }, h('p', { class: 'label label-muted' }, label), h('p', { class: 'num', style: { 'font-size': '18px', 'font-weight': '600' } }, value));
}

function exportCSV(rows) {
  download(
    'specai-ceny-napoju.csv',
    toCSV(['Nápoj', 'Náklad (Kč)', 'Cena bez DPH (Kč)', 'Cena s DPH (Kč)', 'Sazba DPH (%)', 'Marže (%)', 'Zisk / ks (Kč)'], rows.map((r) => [r.name, num(r.cost), num(r.net), num(r.gross), r.d.vatRate ?? '', num(r.marginPct), num(r.profit)])),
    'text/csv;charset=utf-8',
  );
}
