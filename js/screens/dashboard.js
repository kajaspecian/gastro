// [00] Přehled: today's shifts, gaps this week, shopping list.
import { h, btn, screenHead, card, toast } from '../ui.js';
import { getState, replaceState } from '../store.js';
import { buildDemoState } from '../demo-data.js';
import { DAY_NAMES, weekRangeLabel, shortDate, weekDates } from '../lib/dates.js';
import { personById, personChip, scheduleFor, weekMissing, shiftType, todayInfo } from './common.js';

export function render({ go }) {
  const s = getState();
  const { today, wk, day } = todayInfo();
  const empty = s.people.length === 0 && s.drinks.length === 0 && s.products.length === 0 && s.shopping.length === 0;

  const head = screenHead(0, 'Přehled', s.cafe.name || 'Vaše kavárna', `Dnes je ${DAY_NAMES[day - 1]} ${shortDate(today)}, týden ${weekRangeLabel(wk)}.`);

  if (empty) {
    return h(
      'div',
      { class: 'stack' },
      head,
      card(
        h('p', { class: 'label' }, '// Začněte tady'),
        h('h2', { class: 'h-card' }, 'Vyzkoušejte si ukázku na smyšlené kavárně'),
        h('p', { class: 'muted' }, 'Naplním ukázková data kavárny „Kavárna Na Rohu“: pět lidí, směny, docházku, nápoje, alergeny a nákupní seznam. Všechno zůstane jen ve vašem prohlížeči a jedním tlačítkem to zase smažete.'),
        h(
          'div',
          { class: 'row' },
          btn('Naplnit ukázkovými daty', () => {
            replaceState(buildDemoState());
            toast('Ukázková data jsou nahraná.', 'ok');
          }, { primary: true }),
          btn('Začít s prázdnou kavárnou', () => go('tym')),
        ),
      ),
    );
  }

  const sched = scheduleFor(wk);
  const todays = s.operations.shiftTypes
    .map((st) => ({ st, asg: sched.assignments.filter((a) => a.day === day && a.shiftTypeId === st.id) }))
    .filter((x) => x.asg.length);
  const missing = weekMissing(wk).filter((m) => m.day >= day);
  const inNow = s.attendance.filter((e) => e.date === today && !e.out);
  const shop = s.shopping.filter((i) => i.status !== 'stocked');
  const drafts = sched.assignments.filter((a) => a.status === 'draft').length;
  const dates = weekDates(wk);

  return h(
    'div',
    { class: 'stack' },
    head,
    h(
      'div',
      { class: 'kpis' },
      kpi('V práci teď', String(inNow.length)),
      kpi('Neobsazeno tento týden', String(missing.reduce((n, m) => n + m.missing, 0)), missing.length ? 'diff' : 'ok'),
      kpi('Návrhy ke schválení', String(drafts), drafts ? 'diff' : null),
      kpi('K nákupu', String(shop.length)),
    ),
    h(
      'div',
      { class: 'grid-2' },
      card(
        h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Dnešní směny'), h('a', { href: '#/rozpis' }, 'Rozpis →')),
        todays.length
          ? h(
              'ul',
              { class: 'list' },
              todays.map(({ st, asg }) =>
                h(
                  'li',
                  null,
                  h('span', { class: 'mono faint' }, `${st.start}–${st.end}`),
                  h('strong', null, st.name),
                  h('span', { class: 'row' }, asg.map((a) => h('span', { class: ['chip', a.status === 'approved' ? 'chip-approved' : 'chip-draft'] }, personById(a.personId)?.name || '?'))),
                ),
              ),
            )
          : h('p', { class: 'empty' }, 'Dnes nikdo nemá směnu.'),
        inNow.length ? h('p', { class: 'small muted' }, 'Přišli: ', inNow.map((e, i) => [i ? ', ' : '', `${personById(e.personId)?.name || '?'} (${e.in})`])) : null,
      ),
      card(
        h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Kdo chybí v rozpisu'), h('a', { href: '#/rozpis' }, 'Doplnit →')),
        missing.length
          ? h(
              'ul',
              { class: 'list' },
              missing.map((m) =>
                h('li', null, h('span', { class: 'chip chip-error' }, `Chybí ${m.missing}`), h('span', null, `${DAY_NAMES[m.day - 1]} ${shortDate(dates[m.day - 1])}`), h('span', { class: 'muted' }, shiftType(m.shiftTypeId)?.name || '')),
              ),
            )
          : h('p', { class: 'muted' }, sched.assignments.length ? 'Zbytek týdne je obsazený.' : 'Rozpis na tento týden ještě není. ', sched.assignments.length ? null : h('a', { href: '#/rozpis' }, 'Navrhnout rozpis')),
      ),
      card(
        h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Nákupní seznam'), h('a', { href: '#/nakup' }, 'Otevřít →')),
        shop.length
          ? h(
              'ul',
              { class: 'list' },
              shop.slice(0, 8).map((i) => h('li', null, h('span', { class: ['chip', i.status === 'missing' ? 'chip-error' : 'chip-diff'] }, i.status === 'missing' ? 'Chybí' : 'Objednáno'), h('span', null, i.name), h('span', { class: 'faint small' }, [i.qty, i.supplier].filter(Boolean).join(' · ')))),
            )
          : h('p', { class: 'muted' }, 'Nic nechybí.'),
      ),
      card(
        h('h2', { class: 'h-card' }, 'Rychle'),
        h('div', { class: 'row' }, btn('Zapsat příchod', () => go('dochazka'), { icon: 'clock' }), btn('Nákup', () => go('nakup')), btn('Ceny nápojů', () => go('kalkulacka')), btn('Štítky alergenů', () => go('alergeny'))),
      ),
    ),
  );
}

function kpi(label, value, tone) {
  return h('div', { class: 'kpi' }, h('p', { class: 'label label-muted' }, label), h('p', { class: ['big-num', tone === 'diff' && 'diff-neg', tone === 'ok' && 'diff-pos'], style: {} }, value));
}
