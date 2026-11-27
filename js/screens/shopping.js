// [08] Nákupní seznam: quick add, status, group by supplier, copy as text, print.
import { h, btn, iconBtn, screenHead, card, field, toast, copyText, printPage, printHeader, confirmDialog } from '../ui.js';
import { getState, update, uid, uiGet, uiSet } from '../store.js';
import { todayLocal, shortDate } from '../lib/dates.js';

const STATUS = [
  { id: 'missing', label: 'Chybí', chip: 'chip-error' },
  { id: 'ordered', label: 'Objednáno', chip: 'chip-diff' },
  { id: 'stocked', label: 'Naskladněno', chip: 'chip-ok' },
];
const NEXT = { missing: 'ordered', ordered: 'stocked', stocked: 'missing' };

export function render({ rerender }) {
  const s = getState();
  const filter = uiGet('shopFilter', 'open'); // open | all
  const items = s.shopping.filter((i) => filter === 'all' || i.status !== 'stocked');
  const groups = groupBy(items, (i) => i.supplier || 'Bez dodavatele');

  const fName = h('input', { id: 'sh-name', class: 'input', type: 'text', maxlength: '80', required: true, autocomplete: 'off', list: 'dl-names' });
  const fQty = h('input', { id: 'sh-qty', class: 'input', type: 'text', maxlength: '30', placeholder: 'např. 12 l' });
  const fCat = h('input', { id: 'sh-cat', class: 'input', type: 'text', maxlength: '40', list: 'dl-cats', placeholder: 'Sklad, Bar, Kuchyně…' });
  const fSup = h('input', { id: 'sh-sup', class: 'input', type: 'text', maxlength: '60', list: 'dl-sups', placeholder: 'Makro…' });
  const fFreq = h('input', { id: 'sh-freq', type: 'checkbox' });

  const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'cs'));
  const cats = uniq([...s.shopping, ...s.frequentItems].map((i) => i.category));
  const sups = uniq([...s.shopping, ...s.frequentItems].map((i) => i.supplier));

  const addItem = (it) => {
    update((st) => st.shopping.push({ id: uid('s'), name: it.name, qty: it.qty || '', category: it.category || '', supplier: it.supplier || '', status: 'missing' }));
  };

  const form = card(
    h(
      'form',
      {
        onsubmit: (e) => {
          e.preventDefault();
          const nm = fName.value.trim();
          if (!nm) {
            fName.setAttribute('aria-invalid', 'true');
            fName.focus();
            return;
          }
          const it = { name: nm, qty: fQty.value.trim(), category: fCat.value.trim(), supplier: fSup.value.trim() };
          addItem(it);
          if (fFreq.checked && !s.frequentItems.some((f) => f.name.toLowerCase() === nm.toLowerCase())) update((st) => st.frequentItems.push(it));
          toast(`${nm} přidáno.`, 'ok');
          document.getElementById('sh-name')?.focus();
        },
      },
      h('h2', { class: 'h-card' }, 'Přidat položku'),
      h('div', { class: 'form-grid', style: { 'margin-top': '12px' } }, field('Co', fName), field('Kolik', fQty), field('Kategorie', fCat), field('Dodavatel', fSup), h('label', { class: 'check full' }, fFreq, 'Uložit mezi často kupované')),
      h('datalist', { id: 'dl-names' }, s.frequentItems.map((f) => h('option', { value: f.name }))),
      h('datalist', { id: 'dl-cats' }, cats.map((c) => h('option', { value: c }))),
      h('datalist', { id: 'dl-sups' }, sups.map((c) => h('option', { value: c }))),
      h('div', { class: 'row', style: { 'margin-top': '16px' } }, btn('Přidat na seznam', null, { type: 'submit', primary: true, icon: 'plus' })),
    ),
  );

  const quick = card(
    h('h2', { class: 'h-card' }, 'Často kupované'),
    s.frequentItems.length
      ? h(
          'div',
          { class: 'quick' },
          s.frequentItems.map((f, i) =>
            h(
              'span',
              { class: 'row', style: { gap: '0' } },
              btn(`+ ${f.name}`, () => {
                addItem(f);
                toast(`${f.name} přidáno.`, 'ok');
              }, { small: true, aria: { label: `Přidat ${f.name}${f.qty ? `, ${f.qty}` : ''}` } }),
              iconBtn('x', `Odebrat ${f.name} z často kupovaných`, () => update((st) => st.frequentItems.splice(i, 1)), { small: true, class: 'btn-ghost' }),
            ),
          ),
        )
      : h('p', { class: 'muted small' }, 'Při přidávání zaškrtněte „Uložit mezi často kupované“.'),
  );

  const listCard = card(
    printHeader(`${s.cafe.name || 'Kavárna'} · Nákupní seznam`, shortDate(todayLocal())),
    h(
      'div',
      { class: 'card-head' },
      h('h2', { class: 'h-card' }, 'Seznam'),
      h(
        'div',
        { class: 'row no-print' },
        h('div', { class: 'seg', role: 'group', aria: { label: 'Filtr' } }, h('button', { type: 'button', aria: { pressed: filter === 'open' }, onclick: () => (uiSet('shopFilter', 'open'), rerender()) }, 'K nákupu'), h('button', { type: 'button', aria: { pressed: filter === 'all' }, onclick: () => (uiSet('shopFilter', 'all'), rerender()) }, 'Vše')),
      ),
    ),
    items.length
      ? Object.entries(groups).map(([sup, list]) => [
          h('h3', { class: 'group-title' }, sup),
          h(
            'ul',
            { class: 'list' },
            list.map((i) => {
              const st = STATUS.find((x) => x.id === i.status) || STATUS[0];
              return h(
                'li',
                { class: ['shop-item', i.status === 'stocked' && 'done'] },
                h('div', null, h('span', { class: 'nm' }, i.name), i.qty ? h('span', { class: 'num muted' }, ` · ${i.qty}`) : null, i.category ? h('div', { class: 'meta' }, i.category) : null),
                h(
                  'div',
                  { class: 'row' },
                  h('button', { type: 'button', class: ['chip', st.chip], style: { cursor: 'pointer', 'min-height': '36px', background: 'none' }, aria: { label: `${i.name}: ${st.label}. Kliknutím změníte stav.` }, onclick: () => update((s2) => (s2.shopping.find((x) => x.id === i.id).status = NEXT[i.status] || 'missing')) }, st.label),
                  iconBtn('trash', `Smazat ${i.name}`, () => update((s2) => (s2.shopping = s2.shopping.filter((x) => x.id !== i.id))), { small: true, class: 'btn-ghost no-print' }),
                ),
              );
            }),
          ),
        ])
      : h('p', { class: 'empty' }, filter === 'open' ? 'Nic nechybí.' : 'Seznam je prázdný.'),
    h(
      'div',
      { class: 'row no-print', style: { 'margin-top': '16px' } },
      btn('Zkopírovat jako text', () => copyText(asText(s)), { icon: 'copy', small: true, disabled: !s.shopping.some((i) => i.status !== 'stocked') }),
      btn('Tisk', () => printPage('portrait'), { icon: 'print', small: true }),
      s.shopping.some((i) => i.status === 'stocked')
        ? btn('Smazat naskladněné', async () => {
            if (await confirmDialog({ title: 'Smazat naskladněné položky?', confirmLabel: 'Smazat', danger: true })) update((s2) => (s2.shopping = s2.shopping.filter((x) => x.status !== 'stocked')));
          }, { small: true, ghost: true })
        : null,
    ),
  );

  return h('div', { class: 'stack' }, screenHead(8, 'Nákupní seznam', 'Co dokoupit', 'Klepnutím na stav ho přepnete: chybí → objednáno → naskladněno.'), h('div', { class: 'grid-2' }, listCard, h('div', { class: 'stack no-print' }, quick, form)));
}

function groupBy(arr, fn) {
  const out = {};
  for (const x of arr) (out[fn(x)] = out[fn(x)] || []).push(x);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b, 'cs')));
}

export function asText(s) {
  const open = s.shopping.filter((i) => i.status !== 'stocked');
  const g = groupBy(open, (i) => i.supplier || 'Bez dodavatele');
  const lines = [`Nákup – ${s.cafe.name || 'kavárna'} (${shortDate(todayLocal())})`];
  for (const [sup, list] of Object.entries(g)) {
    lines.push('', sup + ':');
    for (const i of list) lines.push(`- ${i.name}${i.qty ? ` (${i.qty})` : ''}${i.status === 'ordered' ? ' [objednáno]' : ''}`);
  }
  lines.push('', '— z ukázky SpecAI · gastro.specai.cz');
  return lines.join('\n');
}
