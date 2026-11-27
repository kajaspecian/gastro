// [02] Provoz: opening hours, shift types, people needed (default + per day).
import { h, btn, iconBtn, screenHead, card, toast, confirmDialog } from '../ui.js';
import { getState, update, uid } from '../store.js';
import { DAY_NAMES, DAY_SHORT } from '../lib/dates.js';
import { shiftFitsOpening } from '../lib/scheduler.js';

export function render() {
  const s = getState();
  const ops = s.operations;

  const hoursRows = DAY_NAMES.map((name, i) => {
    const d = String(i + 1);
    const oh = ops.openingHours[d];
    const open = oh !== null;
    return h(
      'li',
      null,
      h('strong', { class: 'cap', style: { 'min-width': '84px' } }, name),
      h('label', { class: 'check' }, h('input', {
        id: `oh-open-${d}`,
        type: 'checkbox',
        checked: open,
        onchange: (e) => update((st) => (st.operations.openingHours[d] = e.target.checked ? { open: '07:00', close: '19:00' } : null)),
      }), 'otevřeno'),
      open
        ? h(
            'span',
            { class: 'row' },
            h('input', { id: `oh-from-${d}`, class: 'input input-sm', type: 'time', value: oh?.open || '07:00', aria: { label: `${name}: otevíráme v` }, onchange: (e) => update((st) => (st.operations.openingHours[d] = { ...(st.operations.openingHours[d] || {}), open: e.target.value })) }),
            '–',
            h('input', { id: `oh-to-${d}`, class: 'input input-sm', type: 'time', value: oh?.close || '19:00', aria: { label: `${name}: zavíráme v` }, onchange: (e) => update((st) => (st.operations.openingHours[d] = { ...(st.operations.openingHours[d] || {}), close: e.target.value })) }),
          )
        : h('span', { class: 'faint' }, 'zavřeno'),
    );
  });

  const stRows = ops.shiftTypes.map((st, idx) =>
    h(
      'li',
      null,
      h('input', { id: `st-name-${st.id}`, class: 'input input-sm', type: 'text', value: st.name, maxlength: '30', aria: { label: 'Název směny' }, style: { 'max-width': '160px' }, onchange: (e) => setSt(st.id, { name: e.target.value.trim() || st.name }) }),
      h(
        'span',
        { class: 'row' },
        h('input', { id: `st-from-${st.id}`, class: 'input input-sm', type: 'time', value: st.start, aria: { label: `${st.name}: začátek` }, onchange: (e) => setSt(st.id, { start: e.target.value }) }),
        '–',
        h('input', { id: `st-to-${st.id}`, class: 'input input-sm', type: 'time', value: st.end, aria: { label: `${st.name}: konec` }, onchange: (e) => setSt(st.id, { end: e.target.value }) }),
      ),
      h('label', { class: 'row small muted' }, 'lidí:', h('input', { id: `st-need-${st.id}`, class: 'input input-sm', type: 'number', min: '0', max: '10', value: st.needed, style: { width: '72px' }, aria: { label: `${st.name}: kolik lidí` }, onchange: (e) => setSt(st.id, { needed: Math.max(0, Number(e.target.value) || 0) }) })),
      iconBtn('trash', `Smazat směnu ${st.name}`, async () => {
        if (!(await confirmDialog({ title: `Smazat směnu ${st.name}?`, text: 'Zmizí i z rozpisu a dostupností.', confirmLabel: 'Smazat', danger: true }))) return;
        update((s2) => {
          s2.operations.shiftTypes = s2.operations.shiftTypes.filter((x) => x.id !== st.id);
          for (const sch of Object.values(s2.schedules)) sch.assignments = sch.assignments.filter((a) => a.shiftTypeId !== st.id);
        });
      }, { small: true, danger: true, class: idx === 0 && ops.shiftTypes.length === 1 ? 'print-hide' : null }),
    ),
  );

  // per-day overrides grid
  const grid = h(
    'div',
    { class: 'table-wrap' },
    h(
      'table',
      null,
      h('thead', null, h('tr', null, h('th', null, 'Směna'), DAY_SHORT.map((d) => h('th', { class: 'r' }, d)))),
      h(
        'tbody',
        null,
        ops.shiftTypes.map((st) =>
          h(
            'tr',
            null,
            h('th', { scope: 'row' }, st.name),
            DAY_SHORT.map((dn, i) => {
              const day = i + 1;
              const oh = ops.openingHours[String(day)];
              const key = `${day}:${st.id}`;
              if (oh === null || (oh && !shiftFitsOpening(st, oh))) return h('td', { class: 'r faint' }, '—');
              const ov = ops.neededOverrides[key];
              return h(
                'td',
                { class: 'r' },
                h('input', {
                  id: `ov-${key}`,
                  class: 'input input-sm num',
                  type: 'number',
                  min: '0',
                  max: '10',
                  placeholder: String(st.needed),
                  value: Number.isFinite(ov) ? ov : '',
                  style: { width: '64px', 'text-align': 'right' },
                  aria: { label: `${DAY_NAMES[i]}, ${st.name}: kolik lidí (prázdné = ${st.needed})` },
                  onchange: (e) =>
                    update((s2) => {
                      if (e.target.value === '') delete s2.operations.neededOverrides[key];
                      else s2.operations.neededOverrides[key] = Math.max(0, Number(e.target.value) || 0);
                    }),
                }),
              );
            }),
          ),
        ),
      ),
    ),
  );

  return h(
    'div',
    { class: 'stack' },
    screenHead(2, 'Provoz a směny', 'Kdy máme otevřeno', 'Otevírací doba, typy směn a kolik lidí na ně potřebujete. Změny se ukládají hned.'),
    h(
      'div',
      { class: 'grid-2' },
      card(h('h2', { class: 'h-card' }, 'Otevírací doba'), h('ul', { class: 'list' }, hoursRows)),
      card(
        h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Typy směn'), btn('Přidat směnu', () => update((s2) => s2.operations.shiftTypes.push({ id: uid('st'), name: 'Nová směna', start: '10:00', end: '16:00', needed: 1 })), { primary: true, icon: 'plus', small: true })),
        h('ul', { class: 'list' }, stRows),
        h('p', { class: 'hint' }, 'Směna se v daný den počítá, jen když se překrývá s otevírací dobou. Konec před začátkem znamená směnu přes půlnoc.'),
      ),
      h(
        'div',
        { class: 'span-2' },
        card(
          h('h2', { class: 'h-card' }, 'Kolik lidí v konkrétní den'),
          h('p', { class: 'small muted' }, 'Prázdné pole = výchozí počet ze směny. Třeba v pátek odpoledne nebo v sobotu dáte víc lidí.'),
          grid,
          h('div', { class: 'row', style: { 'margin-top': '12px' } }, btn('Vrátit všechny dny na výchozí', () => {
            update((s2) => (s2.operations.neededOverrides = {}));
            toast('Počty vráceny na výchozí.');
          }, { small: true, ghost: true })),
        ),
      ),
    ),
  );
}

function setSt(id, patch) {
  update((s) => Object.assign(s.operations.shiftTypes.find((x) => x.id === id), patch));
}
