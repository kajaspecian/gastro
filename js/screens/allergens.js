// [07] Alergeny: products × 14 EU allergens → printable cards and menu lines.
import { h, btn, iconBtn, screenHead, card, field, toast, confirmDialog, copyText, printPage, printHeader } from '../ui.js';
import { getState, update, uid } from '../store.js';
import { ALLERGENS, allergenLine } from '../lib/allergens.js';
import { DEMO_HOST } from '../config.js';

let editId = null;

export function render({ rerender }) {
  const s = getState();
  const editing = editId ? s.products.find((p) => p.id === editId) : null;
  const checked = new Set(editing?.allergens || []);

  const name = h('input', { id: 'al-name', class: 'input', type: 'text', maxlength: '60', required: true, value: editing?.name || '', autocomplete: 'off' });
  const boxes = ALLERGENS.map((a) => h('input', { type: 'checkbox', id: `al-${a.n}`, value: String(a.n), checked: checked.has(a.n) }));
  const form = card(
    h(
      'form',
      {
        onsubmit: (e) => {
          e.preventDefault();
          const nm = name.value.trim();
          if (!nm) {
            name.setAttribute('aria-invalid', 'true');
            name.focus();
            return;
          }
          const al = boxes.filter((b) => b.checked).map((b) => Number(b.value));
          update((st) => {
            if (editing) Object.assign(st.products.find((p) => p.id === editing.id), { name: nm, allergens: al });
            else st.products.push({ id: uid('pr'), name: nm, allergens: al, note: '' });
          });
          toast(editing ? 'Uloženo.' : `${nm} přidán.`, 'ok');
          editId = null;
          rerender();
        },
      },
      h('h2', { class: 'h-card' }, editing ? `Upravit: ${editing.name}` : 'Nový produkt'),
      h('div', { class: 'stack', style: { 'margin-top': '12px' } }, field('Název jídla nebo produktu', name), h('fieldset', null, h('legend', null, 'Obsahuje alergeny'), h('div', { class: 'al-grid' }, ALLERGENS.map((a, i) => h('label', { class: 'check', title: a.full }, boxes[i], h('span', { class: 'al-num' }, String(a.n)), a.short))))),
      h('div', { class: 'row', style: { 'margin-top': '16px' } }, btn(editing ? 'Uložit změny' : 'Uložit produkt', null, { type: 'submit', primary: true }), editing ? btn('Zrušit', () => ((editId = null), rerender()), { ghost: true }) : null),
    ),
  );

  const cards = h(
    'div',
    { class: 'al-cards' },
    s.products.map((p) => {
      const ns = [...p.allergens].sort((a, b) => a - b);
      return h(
        'article',
        { class: 'al-card' },
        h('p', { class: 'nm' }, p.name),
        ns.length ? h('div', { class: 'nums', aria: { label: `Alergeny ${ns.join(', ')}` } }, ns.map((n) => h('span', null, String(n)))) : h('p', { class: 'nms' }, 'Bez alergenů ze seznamu EU'),
        ns.length ? h('p', { class: 'nms' }, ns.map((n) => ALLERGENS[n - 1].short).join(', ')) : null,
        h('p', { class: 'foot' }, `Za správnost alergenů odpovídá provozovatel · ${DEMO_HOST}`),
      );
    }),
  );

  const lines = s.products.map((p) => allergenLine(p.name, p.allergens));

  return h(
    'div',
    { class: 'stack al-print' },
    h('div', { class: 'al-print-keep' }, printHeader(`${s.cafe.name || 'Kavárna'} · Alergeny`, 'Čísla podle přílohy II nařízení (EU) č. 1169/2011')),
    screenHead(7, 'Alergeny', 'Štítky pro vitrínu a menu', 'Zaškrtněte alergeny, já připravím kartičky k tisku (8 na A4) a řádky do menu.'),
    h('p', { class: 'note', role: 'note' }, 'Za správnost alergenů odpovídá provozovatel.'),
    h(
      'div',
      { class: 'grid-2' },
      form,
      card(
        h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, `Produkty (${s.products.length})`)),
        s.products.length
          ? h(
              'ul',
              { class: 'list' },
              s.products.map((p) =>
                h(
                  'li',
                  null,
                  h('strong', { class: 'spacer' }, p.name),
                  h('span', { class: 'mono faint' }, p.allergens.length ? [...p.allergens].sort((a, b) => a - b).join(', ') : '—'),
                  iconBtn('edit', `Upravit ${p.name}`, () => {
                    editId = p.id;
                    rerender();
                    document.getElementById('al-name')?.focus();
                  }, { small: true }),
                  iconBtn('trash', `Smazat ${p.name}`, async () => {
                    if (await confirmDialog({ title: `Smazat ${p.name}?`, confirmLabel: 'Smazat', danger: true })) update((st) => (st.products = st.products.filter((x) => x.id !== p.id)));
                  }, { small: true, danger: true }),
                ),
              ),
            )
          : h('p', { class: 'empty' }, 'Zatím žádné produkty.'),
      ),
    ),
    card(
      h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Řádky do menu'), h('div', { class: 'row' }, btn('Zkopírovat', () => copyText([...lines, '', legendText()].join('\n')), { small: true, icon: 'copy', disabled: !lines.length }))),
      lines.length ? h('ul', { class: 'list' }, lines.map((l) => h('li', { class: 'mono' }, l))) : h('p', { class: 'muted' }, 'Přidejte produkty.'),
      h('details', { style: { 'margin-top': '12px' } }, h('summary', { class: 'small muted', style: { cursor: 'pointer' } }, 'Legenda 14 alergenů'), h('ol', { class: 'al-legend', style: { 'margin-top': '8px' } }, ALLERGENS.map((a) => h('li', null, h('span', { class: 'al-num' }, `${a.n}`), ' ', a.full)))),
    ),
    h(
      'section',
      { class: 'al-print-keep stack', aria: { label: 'Kartičky k tisku' } },
      h('div', { class: 'row-between no-print' }, h('h2', { class: 'label' }, '// Kartičky'), btn('Tisk kartiček', () => printPage('portrait'), { icon: 'print', small: true, disabled: !s.products.length })),
      cards,
    ),
  );
}

function legendText() {
  return 'Alergeny: ' + ALLERGENS.map((a) => `${a.n} ${a.short.toLowerCase()}`).join(', ') + '.';
}

