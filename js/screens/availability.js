// [03] Dostupnosti: weekly grid per person, click cycles yes → prefer_not → no.
import { h, btn, screenHead, card, iconBtn } from '../ui.js';
import { getState, update, uiGet, uiSet } from '../store.js';
import { DAY_NAMES, DAY_SHORT, weekRangeLabel, shiftWeek } from '../lib/dates.js';
import { shiftFitsOpening } from '../lib/scheduler.js';
import { selectedWeek, setSelectedWeek } from './common.js';

const NEXT = { yes: 'prefer_not', prefer_not: 'no', no: 'yes' };
const LABEL = { yes: 'může', prefer_not: 'raději ne', no: 'nemůže' };
const SYM = { yes: '✓', prefer_not: '~', no: '✕' };

export function render({ go, rerender }) {
  const s = getState();
  if (!s.people.length) {
    return h('div', { class: 'stack' }, head(), h('p', { class: 'empty' }, 'Nejdřív přidejte lidi do týmu. ', h('a', { href: '#/tym' }, 'Tým →')));
  }
  let pid = uiGet('availPerson', s.people[0].id);
  if (!s.people.some((p) => p.id === pid)) pid = s.people[0].id;
  const mode = uiGet('availMode', 'template'); // template | week
  const wk = selectedWeek();
  const person = s.people.find((p) => p.id === pid);
  const ops = s.operations;

  const tmpl = s.availability[pid] || {};
  const ov = ((s.availabilityOverrides || {})[wk] || {})[pid] || {};
  const value = (key) => (mode === 'week' ? ov[key] || tmpl[key] || 'yes' : tmpl[key] || 'yes');

  const setCell = (key) =>
    update((st) => {
      if (mode === 'week') {
        st.availabilityOverrides[wk] = st.availabilityOverrides[wk] || {};
        const o = (st.availabilityOverrides[wk][pid] = st.availabilityOverrides[wk][pid] || {});
        const cur = o[key] || (st.availability[pid] || {})[key] || 'yes';
        o[key] = NEXT[cur];
      } else {
        const t = (st.availability[pid] = st.availability[pid] || {});
        const cur = t[key] || 'yes';
        const nx = NEXT[cur];
        if (nx === 'yes') delete t[key];
        else t[key] = nx;
      }
    });

  const tabs = h(
    'div',
    { class: 'tabs', role: 'tablist', aria: { label: 'Vyberte člověka' } },
    s.people.map((p) =>
      h('button', {
        type: 'button',
        role: 'tab',
        class: 'btn btn-sm tab',
        id: `tab-${p.id}`,
        aria: { selected: p.id === pid },
        onclick: () => {
          uiSet('availPerson', p.id);
          rerender();
        },
      }, h('span', { class: 'dot', style: { '--c': p.color } }), p.name.split(' ')[0]),
    ),
  );

  const modeSeg = h(
    'div',
    { class: 'seg', role: 'group', aria: { label: 'Co upravuji' } },
    h('button', { type: 'button', aria: { pressed: mode === 'template' }, onclick: () => (uiSet('availMode', 'template'), rerender()) }, 'Každý týden'),
    h('button', { type: 'button', aria: { pressed: mode === 'week' }, onclick: () => (uiSet('availMode', 'week'), rerender()) }, 'Jen vybraný týden'),
  );

  const cols = ops.shiftTypes.length;
  const grid = h(
    'div',
    { class: 'avail-grid', style: { '--cols': String(cols) }, role: 'group', aria: { label: `Dostupnost: ${person.name}` } },
    h('span', { class: 'hd' }, ''),
    ops.shiftTypes.map((st) => h('span', { class: 'hd' }, st.name, h('br'), h('span', { class: 'faint' }, `${st.start}–${st.end}`))),
    DAY_NAMES.map((dn, i) => {
      const day = i + 1;
      const oh = ops.openingHours[String(day)];
      return [
        h('span', { class: 'day' }, DAY_SHORT[i]),
        ops.shiftTypes.map((st) => {
          const key = `${day}:${st.id}`;
          if (oh === null || (oh && !shiftFitsOpening(st, oh))) return h('span', { class: 'av av-closed', aria: { label: `${dn}, ${st.name}: zavřeno` } }, '—');
          const v = value(key);
          const overridden = mode === 'week' && ov[key];
          return h(
            'button',
            {
              type: 'button',
              id: `av-${key}`,
              class: ['av', `av-${v}`],
              aria: { label: `${dn}, ${st.name}: ${LABEL[v]}${overridden ? ' (výjimka)' : ''}. Kliknutím změníte.` },
              onclick: () => setCell(key),
            },
            h('span', { class: 'sym', aria: { hidden: 'true' } }, SYM[v]),
            h('span', { class: 'small' }, LABEL[v]),
          );
        }),
      ];
    }),
  );

  return h(
    'div',
    { class: 'stack' },
    head(),
    tabs,
    card(
      h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, person.name), modeSeg),
      mode === 'week'
        ? h(
            'div',
            { class: 'week-nav', style: { 'margin-bottom': '12px' } },
            iconBtn('left', 'Předchozí týden', () => (setSelectedWeek(shiftWeek(wk, -1)), rerender()), { small: true }),
            h('span', { class: 'wk' }, weekRangeLabel(wk), h('small', null, `${wk} · výjimky jen pro tento týden`)),
            iconBtn('right', 'Další týden', () => (setSelectedWeek(shiftWeek(wk, 1)), rerender()), { small: true }),
          )
        : h('p', { class: 'small muted' }, 'Šablona platí pro každý týden. Dovolenou nebo zkoušky zadejte jako výjimku v „Jen vybraný týden“.'),
      h('div', { class: 'avail-legend', style: { 'margin-bottom': '12px' } }, legendItem('yes'), legendItem('prefer_not'), legendItem('no')),
      grid,
      h(
        'div',
        { class: 'row', style: { 'margin-top': '16px' } },
        btn('Vše může', () =>
          update((st) => {
            if (mode === 'week') {
              if (st.availabilityOverrides[wk]) delete st.availabilityOverrides[wk][pid];
            } else delete st.availability[pid];
          }), { small: true }),
        btn('Navrhnout rozpis →', () => go('rozpis'), { small: true, ghost: true }),
      ),
    ),
  );
}

function head() {
  return screenHead(3, 'Dostupnosti', 'Kdo kdy může', 'Klikáním po buňkách přepínáte: může → raději ne → nemůže. „Nemůže“ rozpis nikdy neporuší, „raději ne“ použije jen v nouzi.');
}

function legendItem(v) {
  return h('span', { class: 'row' }, h('span', { class: ['av', `av-${v}`], style: { 'min-height': '28px', width: '36px' }, aria: { hidden: 'true' } }, h('span', { class: 'sym' }, SYM[v])), LABEL[v]);
}
