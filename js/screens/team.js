// [01] Tým: up to 6 people in the demo.
import { h, btn, iconBtn, screenHead, card, field, toast, confirmDialog, fmtCZK } from '../ui.js';
import { getState, update, uid } from '../store.js';
import { LIMITS, ROLES, PERSON_COLORS, AUDIT_URL } from '../config.js';
import { roleLabel } from './common.js';

let formOpen = false;
let editId = null;
let limitHit = false;
let pickedColor = null;

export function render({ rerender }) {
  const s = getState();
  const n = s.people.length;
  const full = n >= LIMITS.people;
  const editing = editId ? s.people.find((p) => p.id === editId) : null;

  const openNew = () => {
    if (full) {
      limitHit = true;
      formOpen = false;
      rerender();
      document.getElementById('limit-msg')?.focus();
      return;
    }
    formOpen = true;
    editId = null;
    pickedColor = PERSON_COLORS.find((c) => !s.people.some((p) => p.color === c)) || PERSON_COLORS[0];
    rerender();
    document.getElementById('p-name')?.focus();
  };

  return h(
    'div',
    { class: 'stack' },
    screenHead(1, 'Tým', 'Kdo u nás pracuje', 'Jména, role a volitelně hodinová sazba pro orientační výpočet v docházce.'),
    h('div', { class: 'row-between' }, h('span', { class: 'counter', aria: { live: 'polite' } }, `${n} / ${LIMITS.people} lidí v ukázce`), btn('Přidat člověka', openNew, { primary: true, icon: 'plus' })),
    limitHit && full
      ? h(
          'p',
          { id: 'limit-msg', class: 'limit-msg', role: 'alert', tabindex: '-1' },
          `V ukázce je limit ${LIMITS.people} lidí. Pro větší tým se ozvěte. `,
          h('a', { href: AUDIT_URL, target: '_blank', rel: 'noopener' }, 'Audit zdarma →'),
        )
      : null,
    formOpen || editing ? personForm(editing, rerender) : null,
    n === 0
      ? h('p', { class: 'empty' }, 'Zatím tu nikdo není. Přidejte prvního člověka, nebo na Přehledu naplňte ukázková data.')
      : h(
          'div',
          { class: 'stack' },
          s.people.map((p) =>
            h(
              'article',
              { class: 'person-card', style: { '--c': p.color } },
              h('span', { class: 'bar', aria: { hidden: 'true' } }),
              h(
                'div',
                null,
                h('p', { class: 'person-name' }, p.name),
                h(
                  'p',
                  { class: 'small muted' },
                  [
                    roleLabel(p.role),
                    p.hourlyRate ? `${fmtCZK(Number(p.hourlyRate))}/h` : 'bez sazby',
                    p.maxHoursPerWeek ? `max ${p.maxHoursPerWeek} h týdně` : null,
                    p.maxShiftsPerDay > 1 ? `až ${p.maxShiftsPerDay} směny denně` : null,
                    p.active === false ? 'neaktivní' : null,
                  ]
                    .filter(Boolean)
                    .join(' · '),
                ),
              ),
              h(
                'div',
                { class: 'row' },
                iconBtn('edit', `Upravit: ${p.name}`, () => {
                  editId = p.id;
                  formOpen = false;
                  pickedColor = p.color;
                  rerender();
                  document.getElementById('p-name')?.focus();
                }),
                iconBtn('trash', `Smazat: ${p.name}`, async () => {
                  const ok = await confirmDialog({ title: `Smazat ${p.name}?`, text: 'Smažu člověka, jeho dostupnosti a směny v rozpisu. Záznamy docházky zůstanou.', confirmLabel: 'Smazat', danger: true });
                  if (!ok) return;
                  update((st) => {
                    st.people = st.people.filter((x) => x.id !== p.id);
                    delete st.availability[p.id];
                    for (const w of Object.values(st.availabilityOverrides)) delete w[p.id];
                    for (const sch of Object.values(st.schedules)) sch.assignments = sch.assignments.filter((a) => a.personId !== p.id);
                  });
                  limitHit = false;
                  toast(`${p.name} smazán(a).`);
                }, { danger: true }),
              ),
            ),
          ),
        ),
  );
}

function personForm(p, rerender) {
  const name = h('input', { id: 'p-name', class: 'input', type: 'text', required: true, maxlength: '60', autocomplete: 'off', value: p?.name || '' });
  const role = h('select', { id: 'p-role', class: 'input' }, ROLES.map((r) => h('option', { value: r.id, selected: (p?.role || 'barista') === r.id }, r.label)));
  const rate = h('input', { id: 'p-rate', class: 'input', type: 'number', min: '0', step: '1', inputmode: 'decimal', value: p?.hourlyRate ?? '' });
  const maxDay = h('input', { id: 'p-maxday', class: 'input', type: 'number', min: '1', max: '3', step: '1', inputmode: 'numeric', value: p?.maxShiftsPerDay ?? '' });
  const maxWeek = h('input', { id: 'p-maxweek', class: 'input', type: 'number', min: '1', max: '80', step: '1', inputmode: 'numeric', value: p?.maxHoursPerWeek ?? '' });
  const active = h('input', { id: 'p-active', type: 'checkbox', checked: p ? p.active !== false : true });

  const swatches = h(
    'div',
    { class: 'swatches', role: 'radiogroup', aria: { label: 'Barva' } },
    PERSON_COLORS.map((c, i) =>
      h('button', {
        type: 'button',
        class: 'swatch',
        role: 'radio',
        style: { '--c': c },
        aria: { checked: pickedColor === c, label: `Barva ${i + 1}` },
        onclick: () => {
          pickedColor = c;
          swatches.querySelectorAll('.swatch').forEach((b) => b.setAttribute('aria-checked', String(b.style.getPropertyValue('--c') === c)));
        },
      }),
    ),
  );

  const close = () => {
    formOpen = false;
    editId = null;
    rerender();
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const nm = name.value.trim();
    if (!nm) {
      name.setAttribute('aria-invalid', 'true');
      name.focus();
      return;
    }
    const num = (el) => (el.value === '' ? null : Math.max(0, Number(el.value)));
    const data = { name: nm, role: role.value, hourlyRate: num(rate), color: pickedColor || PERSON_COLORS[0], active: active.checked, maxShiftsPerDay: num(maxDay), maxHoursPerWeek: num(maxWeek) };
    update((st) => {
      if (p) Object.assign(st.people.find((x) => x.id === p.id), data);
      else st.people.push({ id: uid('p'), ...data });
    });
    toast(p ? 'Uloženo.' : `${nm} přidán(a) do týmu.`, 'ok');
    formOpen = false;
    editId = null;
    rerender();
  };

  return card(
    h(
      'form',
      { onsubmit: onSubmit, aria: { label: p ? 'Upravit člověka' : 'Nový člověk' } },
      h('h2', { class: 'h-card' }, p ? `Upravit: ${p.name}` : 'Nový člověk'),
      h(
        'div',
        { class: 'form-grid' },
        field('Jméno', name),
        field('Role', role),
        field('Hodinová sazba (Kč, nepovinné)', rate),
        h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'Barva'), swatches),
        field('Max. směn za den (nepovinné)', maxDay, 'Výchozí je 1 směna denně.'),
        field('Max. hodin týdně (nepovinné)', maxWeek, 'Hodí se pro brigádníky.'),
        h('label', { class: 'check full' }, active, 'Aktivní (zařazovat do rozpisu)'),
      ),
      h('div', { class: 'row', style: { 'margin-top': '16px' } }, btn(p ? 'Uložit změny' : 'Přidat do týmu', null, { type: 'submit' }), btn('Zrušit', close, { ghost: true })),
    ),
  );
}
