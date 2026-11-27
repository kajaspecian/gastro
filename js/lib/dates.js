// Date helpers. All dates are plain "YYYY-MM-DD" strings, all times "HH:MM".
// Arithmetic is done in UTC so results never depend on the device time zone
// (the app assumes Europe/Prague for "today", see todayLocal()).

export const DAY_NAMES = ['pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota', 'neděle'];
export const DAY_SHORT = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
export const MONTH_NAMES = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

const pad = (n) => String(n).padStart(2, '0');

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatISO(d) {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(dateStr, n) {
  const d = parseDate(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return formatISO(d);
}

/** ISO weekday 1 (Monday) … 7 (Sunday) */
export function isoDow(dateStr) {
  const wd = parseDate(dateStr).getUTCDay();
  return wd === 0 ? 7 : wd;
}

/** ISO 8601 week key, e.g. "2026-W49" */
export function isoWeekKey(dateStr) {
  const d = parseDate(dateStr);
  const dow = isoDow(dateStr);
  d.setUTCDate(d.getUTCDate() + 4 - dow); // Thursday of this week decides the year
  const year = d.getUTCFullYear();
  const jan1 = Date.UTC(year, 0, 1);
  const week = Math.ceil(((d.getTime() - jan1) / 86400000 + 1) / 7);
  return `${year}-W${pad(week)}`;
}

/** Monday of an ISO week key */
export function mondayOfWeek(weekKey) {
  const [y, w] = weekKey.split('-W').map(Number);
  const jan4 = formatISO(new Date(Date.UTC(y, 0, 4)));
  const mondayW1 = addDays(jan4, 1 - isoDow(jan4));
  return addDays(mondayW1, (w - 1) * 7);
}

export function weekDates(weekKey) {
  const mon = mondayOfWeek(weekKey);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

export function shiftWeek(weekKey, delta) {
  return isoWeekKey(addDays(mondayOfWeek(weekKey), delta * 7));
}

export function timeToMin(t) {
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minToTime(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Duration in minutes; an end at or before the start means the shift goes past midnight. */
export function durationMin(start, end) {
  const s = timeToMin(start);
  const e = timeToMin(end);
  if (s === null || e === null) return 0;
  return e > s ? e - s : e + 1440 - s;
}

/** [start, end) interval in minutes from midnight of the shift's day */
export function interval(start, end) {
  const s = timeToMin(start);
  return [s, s + durationMin(start, end)];
}

export function overlaps(a, b) {
  return a[0] < b[1] && b[0] < a[1];
}

export function todayLocal(now = new Date()) {
  // Europe/Prague calendar date, independent of device settings when Intl is available.
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    return parts;
  } catch {
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }
}

export function nowTimeLocal(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  } catch {
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }
}

/** "1. 12." */
export function shortDate(dateStr) {
  const d = parseDate(dateStr);
  return `${d.getUTCDate()}. ${d.getUTCMonth() + 1}.`;
}

/** "1.–7. 12. 2026" */
export function weekRangeLabel(weekKey) {
  const days = weekDates(weekKey);
  const a = parseDate(days[0]);
  const b = parseDate(days[6]);
  if (a.getUTCMonth() === b.getUTCMonth()) {
    return `${a.getUTCDate()}.–${b.getUTCDate()}. ${b.getUTCMonth() + 1}. ${b.getUTCFullYear()}`;
  }
  return `${a.getUTCDate()}. ${a.getUTCMonth() + 1}. – ${b.getUTCDate()}. ${b.getUTCMonth() + 1}. ${b.getUTCFullYear()}`;
}

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthLabel(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function shiftMonth(mk, delta) {
  const [y, m] = mk.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
