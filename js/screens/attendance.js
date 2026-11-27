// [05] Docházka: clock in/out, manual entries, monthly plan × reality.
import { h, btn, iconBtn, screenHead, card, field, toast, download, confirmDialog, fmtCZK, printHeader, printPage } from '../ui.js';
import { getState, update, uid, uiGet, uiSet } from '../store.js';
import { todayLocal, nowTimeLocal, monthKey, monthLabel, shiftMonth, shortDate, DAY_SHORT, isoDow } from '../lib/dates.js';
import { entryMinutes, plannedMinutesByPerson, monthSummary, totals, fmtHM } from '../lib/attendance.js';
import { toCSV, num } from '../lib/csv.js';
import { personById, personChip } from './common.js';

let editId = null;

export function render({ rerender }) {
  const s = getState();
  const today = todayLocal();
  const month = uiGet('attMonth', monthKey(today));

  if (!s.people.length) {
    return h('div', { class: 'stack' }, head(), h('p', { class: 'empty' }, 'Nejdřív přidejte lidi do týmu. ', h('a', { href: '#/tym' }, 'Tým →')));
  }

  // ── clock in / out
  const clock = card(
    h('div', { class: 'card-head' }, h('h2', { class: 'h-card' }, 'Teď'), h('span', { class: 'mono faint' }, `${shortDate(today)} · ${nowTimeLocal()}`)),
    h(
      'div',
      { class: 'clock-list' },
      s.people
        .filter((p) => p.active !== false)
        .map((p) => {
          const open = s.attendance.find((e) => e.personId === p.id && !e.out);
          return h(
            'div',
            { class: ['clock-row', open && 'in'] },
            h('div', null, personChip(p), h('p', { class: 'small faint', style: { margin: '2px 0 0 18px' } }, open ? `v práci od ${open.in}${open.date !== today ? ` (${shortDate(open.date)})` : ''}` : 'není v práci')),
            open
              ? btn('Teď odešel', () => {
                  update((st) => (st.attendance.find((e) => e.id === open.id).out = nowTimeLocal()));
                  toast(`${p.name}: odchod ${nowTimeLocal()}. Přestávku můžete doplnit v záznamu.`, 'ok');
                }, { small: true, aria: { label: `${p.name}: teď odešel` } })
              : btn('Teď přišel', () => {
                  update((st) => st.attendance.push({ id: uid('t'), personId: p.id, date: today, in: nowTimeLocal(), out: null, breakMin: 0, note: '' }));
                  toast(`${p.name}: příchod ${nowTimeLocal()}.`, 'ok');
                }, { small: true, aria: { label: `${p.name}: teď přišel` } }),
          );
        }),
    ),
  );

  // ── manual entry form
  const e0 = editId ? s.attendance.find((e) => e.id === editId) : null;
  const fPerson = h('select', { id: 'att-person', class: 'input' }, s.people.map((p) => h('option', { value: p.id, selected: e0?.personId === p.id }, p.name)));
  const fDate = h('input', { id: 'att-date', class: 'input', type: 'date', value: e0?.date || today, required: true });
  const fIn = h('input', { id: 'att-in', class: 'input', type: 'time', value: e0?.in || '', required: true });
  const fOut = h('input', { id: 'att-out', class: 'input', type: 'time', value: e0?.out || '' });
  const fBreak = h('input', { id: 'att-break', class: 'input', type: 'number', min: '0', max: '600', step: '5', inputmode: 'numeric', value: e0?.breakMin ?? 0 });
  const form = card(
    h(
      'form',
      {
        onsubmit: (ev) => {
          ev.preventDefault();
          if (!fIn.value || !fDate.value) {
            (fDate.value ? fIn : fDate).setAttribute('aria-invalid', 'true');
            return;
          }
          const data = { personId: fPerson.value, date: fDate.value, in: fIn.value, out: fOut.value || null, breakMin: Math.max(0, Number(fBreak.value) || 0) };
          update((st) => {
            if (e0) Object.assign(st.attendance.find((x) => x.id === e0.id), data);
            else st.attendance.push({ id: uid('t'), note: '', ...data });
          });
          toast(e0 ? 'Záznam upraven.' : 'Záznam uložen.', 'ok');
          editId = null;
          rerender();
        },
      },
      h('h2', { class: 'h-card' }, e0 ? 'Upravit záznam' : 'Ruční zápis'),
      h('div', { class: 'form-grid', style: { 'margin-top': '12px' } }, field('Kdo', fPerson), field('Datum', fDate), field('Příchod', fIn), field('Odchod', fOut, 'Prázdné = ještě je v práci.'), field('Přestávka (minuty)', fBreak)),
      h('div', { class: 'row', style: { 'margin-top': '16px' } }, btn(e0 ? 'Uložit změny' : 'Uložit záznam', null, { type: 'submit', primary: true }), e0 ? btn('Zrušit', () => ((editId = null), rerender()), { ghost: true }) : null),
    ),
  );

  // ── month summary
  const planned = plannedMinutesByPerson(s.schedules, s.operations.shiftTypes, month);
  const sum = monthSummary({ people: s.people, entries: s.attendance, plannedByPerson: planned, month });
  const tot = totals(sum);
  const diffCls = (m) => (m < 0 ? 'diff-neg' : m > 0 ? 'diff-pos' : '');

  const summary = card(
    printHeader(`${s.cafe.name || 'Kavárna'} · Docházka`, monthLabel(month)),
    h(
      'div',
      { class: 'card-head' },
      h('h2', { class: 'h-card' }, 'Měsíční přehled'),
      h(
        'div',
        { class: 'week-nav no-print' },
        iconBtn('left', 'Předchozí měsíc', () => (uiSet('attMonth', shiftMonth(month, -1)), rerender()), { small: true }),
        h('span', { class: 'wk cap' }, monthLabel(month)),
        iconBtn('right', 'Další měsíc', () => (uiSet('attMonth', shiftMonth(month, 1)), rerender()), { small: true }),
      ),
    ),
    h(
      'div',
      { class: 'table-wrap' },
      h(
        'table',
        null,
        h('thead', null, h('tr', null, h('th', null, 'Jméno'), h('th', { class: 'r' }, 'Odpracováno'), h('th', { class: 'r' }, 'Plán'), h('th', { class: 'r' }, 'Rozdíl'), h('th', { class: 'r' }, 'Orientačně'))),
        h(
          'tbody',
          null,
          sum.map((r) =>
            h(
              'tr',
              null,
              h('td', null, personChip(personById(r.personId)), r.openEntries ? h('span', { class: 'chip chip-diff', style: { 'margin-left': '6px' } }, 'v práci') : null),
              h('td', { class: 'r num' }, fmtHM(r.workedMin)),
              h('td', { class: 'r num' }, fmtHM(r.plannedMin)),
              h('td', { class: ['r num', diffCls(r.diffMin)] }, r.diffMin > 0 ? `+${fmtHM(r.diffMin)}` : fmtHM(r.diffMin)),
              h('td', { class: 'r num' }, r.amount === null ? h('span', { class: 'faint' }, 'bez sazby') : fmtCZK(r.amount)),
            ),
          ),
        ),
        h('tfoot', null, h('tr', null, h('td', null, 'Celkem'), h('td', { class: 'r num' }, fmtHM(tot.workedMin)), h('td', { class: 'r num' }, fmtHM(tot.plannedMin)), h('td', { class: ['r num', diffCls(tot.diffMin)] }, fmtHM(tot.diffMin)), h('td', { class: 'r num' }, fmtCZK(tot.amount)))),
      ),
    ),
    h('p', { class: 'note' }, 'Orientační výpočet, nenahrazuje mzdové účetnictví.'),
    h('p', { class: 'small faint' }, 'Plán počítám jen ze schválených směn v rozpisu. Částka = odpracované hodiny × sazba, bez příplatků, daní a pojištění.'),
    h('div', { class: 'row no-print', style: { 'margin-top': '12px' } }, btn('CSV přehledu', () => exportSummary(month, sum), { icon: 'download', small: true }), btn('CSV záznamů', () => exportEntries(month), { icon: 'download', small: true }), btn('Tisk', () => printPage('portrait'), { icon: 'print', small: true })),
  );

  // ── entries list
  const entries = s.attendance.filter((e) => monthKey(e.date) === month).sort((a, b) => (b.date + b.in).localeCompare(a.date + a.in));
  const list = card(
    h('h2', { class: 'h-card' }, `Záznamy (${entries.length})`),
    entries.length
      ? h(
          'ul',
          { class: 'list' },
          entries.slice(0, 60).map((e) => {
            const m = entryMinutes(e);
            return h(
              'li',
              null,
              h('span', { class: 'mono faint', style: { 'min-width': '72px' } }, `${DAY_SHORT[isoDow(e.date) - 1]} ${shortDate(e.date)}`),
              personChip(personById(e.personId)),
              h('span', { class: 'num' }, `${e.in}–${e.out || '…'}`),
              e.breakMin ? h('span', { class: 'small faint' }, `pauza ${e.breakMin} min`) : null,
              h('span', { class: 'num spacer', style: { 'text-align': 'right' } }, m === null ? 'v práci' : fmtHM(m)),
              h(
                'span',
                { class: 'row no-print' },
                iconBtn('edit', 'Upravit záznam', () => {
                  editId = e.id;
                  rerender();
                  document.getElementById('att-person')?.focus();
                }, { small: true }),
                iconBtn('trash', 'Smazat záznam', async () => {
                  if (await confirmDialog({ title: 'Smazat záznam docházky?', confirmLabel: 'Smazat', danger: true })) update((st) => (st.attendance = st.attendance.filter((x) => x.id !== e.id)));
                }, { small: true, danger: true }),
              ),
            );
          }),
        )
      : h('p', { class: 'muted' }, 'V tomto měsíci zatím nic.'),
  );

  return h('div', { class: 'stack' }, head(), h('div', { class: 'grid-2' }, h('div', { class: 'stack no-print' }, clock, form), h('div', { class: 'stack' }, summary)), h('div', { class: 'no-print' }, list));
}

function head() {
  return screenHead(5, 'Docházka', 'Kdo kdy přišel a odešel', 'Jedním klepnutím zapíšete příchod a odchod, nebo zadáte čas ručně.');
}

function exportSummary(month, sum) {
  const rows = sum.map((r) => [month, r.name, num(r.workedMin / 60), num(r.plannedMin / 60), num(r.diffMin / 60), r.amount === null ? '' : num(r.amount)]);
  download(`specai-dochazka-prehled-${month}.csv`, toCSV(['Měsíc', 'Jméno', 'Odpracováno (h)', 'Plán (h)', 'Rozdíl (h)', 'Orientační částka (Kč)'], rows), 'text/csv;charset=utf-8');
}

function exportEntries(month) {
  const s = getState();
  const rows = s.attendance
    .filter((e) => monthKey(e.date) === month)
    .sort((a, b) => (a.date + a.in).localeCompare(b.date + b.in))
    .map((e) => {
      const m = entryMinutes(e);
      return [e.date, personById(e.personId)?.name || '?', e.in, e.out || '', e.breakMin || 0, m === null ? '' : num(m / 60)];
    });
  download(`specai-dochazka-zaznamy-${month}.csv`, toCSV(['Datum', 'Jméno', 'Příchod', 'Odchod', 'Přestávka (min)', 'Odpracováno (h)'], rows), 'text/csv;charset=utf-8');
}
