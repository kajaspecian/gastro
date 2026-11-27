// [04] Rozpis směn: propose (dashed = draft), approve (solid lime), edit, export.
import { h, btn, iconBtn, screenHead, card, toast, download, printPage, printHeader } from '../ui.js';
import { getState, update, uid } from '../store.js';
import { EXPORT_CREDIT, DEMO_HOST } from '../config.js';
import { DAY_NAMES, DAY_SHORT, weekDates, weekRangeLabel, shiftWeek, shortDate, durationMin, interval, overlaps, isoWeekKey, todayLocal, addDays, timeToMin } from '../lib/dates.js';
import { proposeSchedule, neededFor } from '../lib/scheduler.js';
import { toCSV, num } from '../lib/csv.js';
import { buildICS } from '../lib/ics.js';
import { personById, selectedWeek, setSelectedWeek, scheduleFor, availabilityFor, minutesInWeek, hours, roleLabel, slug } from './common.js';

let dragId = null;
let mobileDay = null; // 1..7, the day shown on phones
let mobileWeek = null;

export function render({ rerender }) {
  const s = getState();
  const wk = selectedWeek();
  const dates = weekDates(wk);
  const today = todayLocal();
  const sched = scheduleFor(wk);
  const ops = s.operations;
  const avail = availabilityFor(wk);
  const activePeople = s.people.filter((p) => p.active !== false);
  const drafts = sched.assignments.filter((a) => a.status === 'draft');

  const ensure = (st) => (st.schedules[wk] = st.schedules[wk] || { assignments: [], warnings: [] });

  const propose = () => {
    if (!activePeople.length) {
      toast('Nejdřív přidejte lidi do týmu.', 'warn');
      return;
    }
    const locked = sched.assignments.filter((a) => a.status === 'approved');
    const res = proposeSchedule({ people: s.people, shiftTypes: ops.shiftTypes, openingHours: ops.openingHours, neededOverrides: ops.neededOverrides, availability: avail, locked });
    update((st) => {
      const sc = ensure(st);
      const keep = sc.assignments.filter((a) => a.status === 'approved');
      const fresh = res.assignments.filter((a) => a.status === 'draft').map((a) => ({ id: uid('a'), ...a }));
      sc.assignments = [...keep, ...fresh];
      sc.generatedAt = new Date().toISOString();
      sc.warnings = res.warnings;
    });
    const miss = res.unfilled.reduce((n, u) => n + u.missing, 0);
    toast(miss ? `Návrh je hotový. Neobsazeno zůstává ${miss} míst.` : 'Návrh je hotový, všechno obsazeno. Zkontrolujte a schvalte.', miss ? 'warn' : 'ok');
  };

  const approveAll = () => update((st) => ensure(st).assignments.forEach((a) => (a.status = 'approved')));
  const setAsg = (id, patch) => update((st) => Object.assign(ensure(st).assignments.find((a) => a.id === id), patch));
  const removeAsg = (id) => update((st) => (ensure(st).assignments = ensure(st).assignments.filter((a) => a.id !== id)));
  const addAsg = (day, stId, personId) => update((st) => ensure(st).assignments.push({ id: uid('a'), day, shiftTypeId: stId, personId, status: 'draft' }));

  const warnFor = (a) => {
    const v = (avail[a.personId] || {})[`${a.day}:${a.shiftTypeId}`];
    if (v === 'no') return 'nemůže';
    const st = ops.shiftTypes.find((x) => x.id === a.shiftTypeId);
    const iv = st ? interval(st.start, st.end) : null;
    const clash = sched.assignments.some((b) => {
      if (b.id === a.id || b.personId !== a.personId || b.day !== a.day) return false;
      const sb = ops.shiftTypes.find((x) => x.id === b.shiftTypeId);
      return sb && iv && (b.shiftTypeId === a.shiftTypeId || overlaps(iv, interval(sb.start, sb.end)));
    });
    if (clash) return 'kolize';
    if (v === 'prefer_not') return 'raději ne';
    return null;
  };

  const asgEl = (a, compact) => {
    const p = personById(a.personId);
    const w = warnFor(a);
    const draft = a.status === 'draft';
    const label = `${DAY_NAMES[a.day - 1]}, ${ops.shiftTypes.find((x) => x.id === a.shiftTypeId)?.name}: ${p?.name || '?'} (${draft ? 'návrh' : 'schváleno'})`;
    const el = h(
      'div',
      {
        class: ['asg', draft ? 'asg-draft' : 'asg-approved'],
        draggable: 'true',
        data: { id: a.id },
        ondragstart: (e) => {
          dragId = a.id;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', a.id);
        },
        ondragend: () => (dragId = null),
      },
      h('span', { class: 'dot', style: { '--c': p?.color || '#8A8F98' } }),
      h('span', { class: 'print-name' }, p?.name || '?'),
      h(
        'select',
        {
          class: 'input',
          id: `asg-sel-${a.id}`,
          aria: { label: `Osoba na směně: ${label}` },
          onchange: (e) => (e.target.value === '__del' ? removeAsg(a.id) : setAsg(a.id, { personId: e.target.value })),
        },
        s.people.map((pp) => h('option', { value: pp.id, selected: pp.id === a.personId }, compact ? shortName(pp.name) : pp.name)),
        !p ? h('option', { value: a.personId, selected: true }, 'Smazaný člověk') : null,
        h('option', { value: '__del' }, '— odebrat ze směny —'),
      ),
      w ? h('span', { class: 'asg-warn', title: w }, w) : null,
      draft
        ? iconBtn('check', `Schválit: ${label}`, () => setAsg(a.id, { status: 'approved' }), { small: true })
        : iconBtn('x', `Vrátit na návrh: ${label}`, () => setAsg(a.id, { status: 'draft' }), { small: true }),
    );
    return el;
  };

  const dropProps = (day, stId) => ({
    ondragover: (e) => {
      if (!dragId) return;
      e.preventDefault();
      e.currentTarget.classList.add('drop-target');
    },
    ondragleave: (e) => e.currentTarget.classList.remove('drop-target'),
    ondrop: (e) => {
      e.preventDefault();
      e.currentTarget.classList.remove('drop-target');
      const id = dragId || e.dataTransfer.getData('text/plain');
      dragId = null;
      if (id) setAsg(id, { day, shiftTypeId: stId });
    },
  });

  const slotContent = (day, st, compact) => {
    const need = neededFor(day, st, ops);
    const list = sched.assignments.filter((a) => a.day === day && a.shiftTypeId === st.id);
    const missing = Math.max(0, need - list.length);
    const addSel = h(
      'select',
      {
        class: 'input add-sel',
        id: `add-${day}-${st.id}`,
        aria: { label: `Přidat člověka: ${DAY_NAMES[day - 1]}, ${st.name}` },
        onchange: (e) => e.target.value && addAsg(day, st.id, e.target.value),
      },
      h('option', { value: '' }, missing ? '+ doplnit' : '+ přidat'),
      activePeople.filter((p) => !list.some((a) => a.personId === p.id)).map((p) => h('option', { value: p.id }, p.name)),
    );
    return [
      list.map((a) => asgEl(a, compact)),
      missing ? h('div', { class: 'missing', role: 'status' }, h('span', null, `Chybí ${missing}`), addSel) : need || list.length ? addSel : null,
    ];
  };

  // desktop / print grid
  const grid = h(
    'div',
    { class: 'sched-table' },
    h(
      'div',
      { class: 'sched-grid' },
      h('span', { class: 'hd' }, ''),
      dates.map((d, i) => h('span', { class: ['hd', d === today && 'today'] }, `${DAY_SHORT[i]} ${shortDate(d)}`)),
      ops.shiftTypes
        .filter((st) => [1, 2, 3, 4, 5, 6, 7].some((day) => neededFor(day, st, ops) || sched.assignments.some((a) => a.day === day && a.shiftTypeId === st.id)))
        .map((st) => [
          h('span', { class: 'rowh' }, st.name, h('span', { class: 't' }, `${st.start}–${st.end}`)),
          [1, 2, 3, 4, 5, 6, 7].map((day) => {
            const closed = ops.openingHours[String(day)] === null;
            return h('div', { class: ['cell', closed && 'closed'], ...(closed ? {} : dropProps(day, st.id)) }, closed ? h('span', { class: 'faint small' }, 'zavřeno') : slotContent(day, st, true));
          }),
        ]),
    ),
  );

  // mobile: day tabs + one day at a time (desktop keeps the full week grid)
  if (mobileWeek !== wk || !mobileDay) {
    mobileWeek = wk;
    const ti = dates.indexOf(today);
    mobileDay = ti >= 0 ? ti + 1 : 1;
  }
  const dayHasGap = (day) => ops.shiftTypes.some((st) => neededFor(day, st, ops) > sched.assignments.filter((a) => a.day === day && a.shiftTypeId === st.id).length);
  const dayTabs = h(
    'div',
    { class: 'day-tabs', role: 'tablist', aria: { label: 'Den v týdnu' } },
    dates.map((d, i) =>
      h(
        'button',
        {
          type: 'button',
          role: 'tab',
          id: `day-tab-${i + 1}`,
          class: ['day-tab', d === today && 'is-today'],
          aria: { selected: mobileDay === i + 1, label: `${DAY_NAMES[i]} ${shortDate(d)}${dayHasGap(i + 1) ? ', chybí lidi' : ''}` },
          onclick: () => {
            mobileDay = i + 1;
            rerender();
          },
        },
        h('span', { class: 'dn' }, DAY_SHORT[i]),
        h('span', { class: 'dd' }, String(Number(d.slice(8)))),
        dayHasGap(i + 1) ? h('span', { class: 'gap-dot', aria: { hidden: 'true' } }) : null,
      ),
    ),
  );
  const oneDay = (() => {
    const i = mobileDay - 1;
    const day = mobileDay;
    const d = dates[i];
    const closed = ops.openingHours[String(day)] === null;
    const sts = ops.shiftTypes.filter((st) => neededFor(day, st, ops) || sched.assignments.some((a) => a.day === day && a.shiftTypeId === st.id));
    return h(
      'section',
      { class: ['sday', d === today && 'today'], aria: { label: `${DAY_NAMES[i]} ${shortDate(d)}` } },
      h('div', { class: 'sday-head' }, h('strong', null, `${DAY_NAMES[i]} ${shortDate(d)}`), d === today ? h('span', { class: 'chip chip-muted' }, 'dnes') : null),
      closed || !sts.length
        ? h('p', { class: 'faint small' }, 'zavřeno')
        : sts.map((st) => h('div', { class: 'slot' }, h('div', { class: 'slot-head' }, h('span', null, st.name), h('span', { class: 't' }, `${st.start}–${st.end}`)), slotContent(day, st))),
    );
  })();
  const daysList = h('div', { class: 'sched-days' }, dayTabs, oneDay);

  // hours per person
  const mins = minutesInWeek(wk);
  const maxMin = Math.max(1, ...Object.values(mins));
  const hoursCard = card(
    h('h2', { class: 'h-card' }, 'Hodiny v týdnu'),
    h(
      'div',
      { class: 'hours-list' },
      s.people.map((p) =>
        h(
          'div',
          { class: 'hours-row' },
          h('span', { class: 'person' }, h('span', { class: 'dot', style: { '--c': p.color } }), h('span', { class: 'person-name' }, p.name), p.maxHoursPerWeek ? h('span', { class: 'faint small' }, `(max ${p.maxHoursPerWeek} h)`) : null),
          h('span', { class: 'num' }, hours(mins[p.id] || 0)),
          h('span', { class: 'hbar', aria: { hidden: 'true' } }, h('span', { style: { width: `${((mins[p.id] || 0) / maxMin) * 100}%`, '--c': p.color } })),
        ),
      ),
    ),
  );

  // exports
  const icsSel = h('select', { class: 'input input-sm', id: 'ics-person', aria: { label: 'Kalendář pro koho' } }, s.people.map((p) => h('option', { value: p.id }, p.name)));
  const exportCard = card(
    h('h2', { class: 'h-card' }, 'Výstupy'),
    h('div', { class: 'row' }, btn('Tisk / PDF', () => printPage('landscape'), { icon: 'print' }), btn('CSV', () => exportCSV(wk), { icon: 'download' })),
    h('p', { class: 'small muted', style: { 'margin-top': '12px' } }, 'Osobní kalendář (.ics) pro každého zvlášť. Jdou do něj jen schválené směny.'),
    h('div', { class: 'row' }, icsSel, btn('Stáhnout .ics', () => exportICS(wk, icsSel.value), { icon: 'calendar', small: true })),
  );

  return h(
    'div',
    { class: 'stack' },
    printHeader(`${s.cafe.name || 'Kavárna'} · Rozpis směn`, `${weekRangeLabel(wk)} (${wk})`),
    screenHead(4, 'Rozpis směn', 'Rozpis na týden', 'Rozpis navrhnu podle dostupností a rovnoměrně rozložím hodiny. Čárkovaně je návrh, plná limetka znamená, že jste to schválili.'),
    h(
      'div',
      { class: 'row-between no-print' },
      h(
        'div',
        { class: 'week-nav' },
        iconBtn('left', 'Předchozí týden', () => (setSelectedWeek(shiftWeek(wk, -1)), rerender())),
        h('span', { class: 'wk' }, weekRangeLabel(wk), h('small', null, wk === isoWeekKey(today) ? `${wk} · tento týden` : wk)),
        iconBtn('right', 'Další týden', () => (setSelectedWeek(shiftWeek(wk, 1)), rerender())),
        wk !== isoWeekKey(today) ? btn('Dnes', () => (setSelectedWeek(isoWeekKey(today)), rerender()), { small: true, ghost: true }) : null,
      ),
      h('div', { class: 'row' }, btn('Navrhnout rozpis', propose, { primary: true, icon: 'magic' }), drafts.length ? btn(`Schválit vše (${drafts.length})`, approveAll, { icon: 'check' }) : null),
    ),
    h('div', { class: 'legend no-print' }, h('span', { class: 'chip chip-draft' }, 'Návrh'), h('span', { class: 'chip chip-approved' }, 'Schváleno'), h('span', { class: 'chip chip-error' }, 'Chybí'), h('span', { class: 'chip chip-diff' }, 'Raději ne / nemůže / kolize')),
    !sched.assignments.length
      ? h('p', { class: 'empty no-print' }, activePeople.length ? 'Na tento týden zatím není rozpis. Klikněte na „Navrhnout rozpis“.' : 'Nejdřív přidejte lidi do týmu a vyplňte, kdy můžou.')
      : null,
    grid,
    daysList,
    h('div', { class: 'grid-2 no-print' }, hoursCard, exportCard),
    h('p', { class: 'small faint no-print' }, 'Přetahování funguje na počítači myší. Na telefonu a z klávesnice měníte osobu výběrem v buňce.'),
  );
}

/** "Jana Horáková" → "Jana H." */
function shortName(n) {
  const parts = String(n).trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
}

function rows(wk) {
  const s = getState();
  const dates = weekDates(wk);
  const sched = scheduleFor(wk);
  const out = [];
  for (let day = 1; day <= 7; day++) {
    for (const st of s.operations.shiftTypes) {
      const list = sched.assignments.filter((a) => a.day === day && a.shiftTypeId === st.id);
      const need = neededFor(day, st, s.operations);
      for (const a of list) {
        const p = personById(a.personId);
        out.push([dates[day - 1], DAY_NAMES[day - 1], st.name, st.start, st.end, num(durationMin(st.start, st.end) / 60, 1), p?.name || '?', roleLabel(p?.role), a.status === 'approved' ? 'schváleno' : 'návrh']);
      }
      for (let i = list.length; i < need; i++) out.push([dates[day - 1], DAY_NAMES[day - 1], st.name, st.start, st.end, num(durationMin(st.start, st.end) / 60, 1), 'NEOBSAZENO', '', 'chybí']);
    }
  }
  return out;
}

function exportCSV(wk) {
  const csv = toCSV(['Datum', 'Den', 'Směna', 'Od', 'Do', 'Hodiny', 'Jméno', 'Role', 'Stav'], rows(wk));
  download(`specai-rozpis-${wk}.csv`, csv, 'text/csv;charset=utf-8');
}

function exportICS(wk, personId) {
  const s = getState();
  const p = personById(personId);
  if (!p) return;
  const dates = weekDates(wk);
  const events = scheduleFor(wk)
    .assignments.filter((a) => a.personId === personId && a.status === 'approved')
    .map((a) => {
      const st = s.operations.shiftTypes.find((x) => x.id === a.shiftTypeId);
      if (!st) return null;
      const date = dates[a.day - 1];
      const overnight = timeToMin(st.start) + durationMin(st.start, st.end) > 1440;
      return {
        uid: `${wk}-${a.id}@${DEMO_HOST}`,
        date,
        start: st.start,
        endDate: overnight ? addDays(date, 1) : date,
        end: st.end,
        summary: `Směna ${st.name} · ${s.cafe.name || 'Kavárna'}`,
        description: `${p.name}, ${st.start}–${st.end}.\n${EXPORT_CREDIT}`,
      };
    })
    .filter(Boolean);
  if (!events.length) {
    toast(`${p.name} nemá v tomto týdnu žádnou schválenou směnu.`, 'warn');
    return;
  }
  download(`specai-smeny-${slug(p.name)}-${wk}.ics`, buildICS({ calName: `Směny – ${p.name}`, events }), 'text/calendar;charset=utf-8');
  toast(`Kalendář pro ${p.name}: ${events.length} směn.`, 'ok');
}

