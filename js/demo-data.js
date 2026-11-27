// Sample data for the made-up "Kavárna Na Rohu". All names are invented.
import { emptyState } from './store.js';
import { proposeSchedule, mergedAvailability } from './lib/scheduler.js';
import { todayLocal, isoWeekKey, shiftWeek, weekDates } from './lib/dates.js';

export function buildDemoState(today = todayLocal()) {
  const s = emptyState();
  s.cafe.name = 'Kavárna Na Rohu';

  s.people = [
    { id: 'p_jana', name: 'Jana Horáková', role: 'vedouci', hourlyRate: 230, color: '#7AA2FF', active: true, maxShiftsPerDay: null, maxHoursPerWeek: null },
    { id: 'p_tomas', name: 'Tomáš Kříž', role: 'barista', hourlyRate: 190, color: '#FF8FB1', active: true, maxShiftsPerDay: null, maxHoursPerWeek: null },
    { id: 'p_eliska', name: 'Eliška Dvořáková', role: 'barista', hourlyRate: 185, color: '#5ED3F3', active: true, maxShiftsPerDay: null, maxHoursPerWeek: null },
    { id: 'p_marek', name: 'Marek Holub', role: 'kuchar', hourlyRate: 210, color: '#C9A7FF', active: true, maxShiftsPerDay: null, maxHoursPerWeek: null },
    { id: 'p_petra', name: 'Petra Veselá', role: 'barista', hourlyRate: 175, color: '#FFB86B', active: true, maxShiftsPerDay: null, maxHoursPerWeek: 18 },
  ];

  s.operations = {
    openingHours: {
      1: { open: '07:00', close: '19:00' },
      2: { open: '07:00', close: '19:00' },
      3: { open: '07:00', close: '19:00' },
      4: { open: '07:00', close: '19:00' },
      5: { open: '07:00', close: '19:00' },
      6: { open: '08:00', close: '18:00' },
      7: null,
    },
    shiftTypes: [
      { id: 'st_r', name: 'Ranní', start: '07:00', end: '13:00', needed: 2 },
      { id: 'st_o', name: 'Odpolední', start: '13:00', end: '19:00', needed: 1 },
      { id: 'st_c', name: 'Celodenní', start: '07:00', end: '19:00', needed: 0 },
    ],
    neededOverrides: { '5:st_o': 2, '6:st_r': 3, '6:st_o': 3 },
  };

  s.availability = {
    p_jana: { '6:st_r': 'prefer_not', '6:st_o': 'no' },
    p_tomas: { '1:st_r': 'no', '2:st_r': 'no', '3:st_r': 'prefer_not' },
    p_eliska: { '4:st_o': 'no', '5:st_o': 'no', '6:st_r': 'prefer_not' },
    p_marek: { '1:st_o': 'no', '2:st_o': 'no', '3:st_o': 'no', '4:st_o': 'no', '5:st_o': 'no', '6:st_o': 'no' },
    p_petra: { '1:st_r': 'no', '2:st_r': 'no', '3:st_r': 'no', '4:st_r': 'no', '5:st_r': 'no' },
  };

  // last week fully approved, this week partly approved
  const thisWeek = isoWeekKey(today);
  const lastWeek = shiftWeek(thisWeek, -1);
  for (const wk of [lastWeek, thisWeek]) {
    const res = proposeSchedule({
      people: s.people,
      shiftTypes: s.operations.shiftTypes,
      openingHours: s.operations.openingHours,
      neededOverrides: s.operations.neededOverrides,
      availability: mergedAvailability(s.availability, {}),
    });
    const approveUpTo = wk === lastWeek ? 7 : 3;
    s.schedules[wk] = {
      generatedAt: new Date().toISOString(),
      assignments: res.assignments.map((a, i) => ({ id: `a_${wk}_${i}`, ...a, status: a.day <= approveUpTo ? 'approved' : 'draft' })),
      warnings: res.warnings,
    };
  }

  // attendance for approved shifts before today (small deterministic deviations)
  const st = Object.fromEntries(s.operations.shiftTypes.map((t) => [t.id, t]));
  let i = 0;
  for (const wk of [lastWeek, thisWeek]) {
    const dates = weekDates(wk);
    for (const a of s.schedules[wk].assignments) {
      if (a.status !== 'approved') continue;
      const date = dates[a.day - 1];
      if (date >= today) continue;
      const t = st[a.shiftTypeId];
      const jitterIn = [-5, 0, 3, -10, 0, 7][i % 6];
      const jitterOut = [10, 0, -5, 25, 0, 15][i % 6];
      s.attendance.push({ id: `t_${i}`, personId: a.personId, date, in: shift(t.start, jitterIn), out: shift(t.end, jitterOut), breakMin: [20, 30, 15][i % 3], note: '' });
      i++;
    }
  }
  // someone is in right now
  const todayDow = weekDates(thisWeek).indexOf(today) + 1;
  const now = s.schedules[thisWeek].assignments.find((a) => a.day === todayDow && a.status === 'approved');
  if (now) s.attendance.push({ id: 't_now', personId: now.personId, date: today, in: st[now.shiftTypeId].start, out: null, breakMin: 0, note: '' });

  s.ingredients = [
    { id: 'i_kava', name: 'Káva zrnková (espresso směs)', unit: 'g', packSize: 1000, packPrice: 690 },
    { id: 'i_mleko', name: 'Mléko plnotučné 3,5 %', unit: 'ml', packSize: 1000, packPrice: 24 },
    { id: 'i_ovesne', name: 'Ovesné mléko barista', unit: 'ml', packSize: 1000, packPrice: 62 },
    { id: 'i_sirup', name: 'Sirup vanilka', unit: 'ml', packSize: 700, packPrice: 289 },
    { id: 'i_kelimek', name: 'Kelímek 300 ml + víčko', unit: 'ks', packSize: 50, packPrice: 160 },
    { id: 'i_caj', name: 'Čaj sypaný', unit: 'g', packSize: 250, packPrice: 340 },
  ];
  s.drinks = [
    { id: 'd_esp', name: 'Espresso', items: [{ ingredientId: 'i_kava', qty: 9 }], mode: 'price', salePrice: 45, targetMarginPct: null, priceIncludesVat: false, vatRate: null },
    { id: 'd_capp', name: 'Cappuccino', items: [{ ingredientId: 'i_kava', qty: 18 }, { ingredientId: 'i_mleko', qty: 150 }], mode: 'price', salePrice: 62, targetMarginPct: null, priceIncludesVat: false, vatRate: null },
    { id: 'd_flat', name: 'Flat white (ovesné)', items: [{ ingredientId: 'i_kava', qty: 18 }, { ingredientId: 'i_ovesne', qty: 120 }], mode: 'price', salePrice: 70, targetMarginPct: null, priceIncludesVat: false, vatRate: null },
    { id: 'd_latte', name: 'Vanilkové latte s sebou', items: [{ ingredientId: 'i_kava', qty: 18 }, { ingredientId: 'i_mleko', qty: 220 }, { ingredientId: 'i_sirup', qty: 20 }, { ingredientId: 'i_kelimek', qty: 1 }], mode: 'margin', salePrice: null, targetMarginPct: 70, priceIncludesVat: false, vatRate: null },
    { id: 'd_caj', name: 'Čaj (konvička)', items: [{ ingredientId: 'i_caj', qty: 5 }], mode: 'price', salePrice: 55, targetMarginPct: null, priceIncludesVat: false, vatRate: null },
  ];

  s.products = [
    { id: 'pr_mrkev', name: 'Mrkvový dort', allergens: [1, 3, 7, 8], note: '' },
    { id: 'pr_croissant', name: 'Máslový croissant', allergens: [1, 3, 7], note: '' },
    { id: 'pr_bagel', name: 'Bagel s lososem', allergens: [1, 4, 7, 11], note: '' },
    { id: 'pr_hummus', name: 'Hummus se zeleninou', allergens: [9, 11], note: '' },
    { id: 'pr_cheese', name: 'Cheesecake', allergens: [1, 3, 7], note: '' },
    { id: 'pr_salat', name: 'Salát s hořčičným dresinkem', allergens: [10, 12], note: '' },
  ];

  s.frequentItems = [
    { name: 'Mléko 3,5 %', qty: '12 l', category: 'Bar', supplier: 'Makro' },
    { name: 'Ovesné mléko', qty: '6 l', category: 'Bar', supplier: 'Makro' },
    { name: 'Káva espresso směs', qty: '3 kg', category: 'Sklad', supplier: 'Pražírna Kolečko' },
    { name: 'Kelímky 300 ml', qty: '200 ks', category: 'Sklad', supplier: 'Obaly Plus' },
    { name: 'Máslo', qty: '2 kg', category: 'Kuchyně', supplier: 'Makro' },
    { name: 'Ubrousky', qty: '1 bal.', category: 'Provoz', supplier: 'Obaly Plus' },
  ];
  s.shopping = [
    { id: 's_1', name: 'Mléko 3,5 %', qty: '12 l', category: 'Bar', supplier: 'Makro', status: 'missing' },
    { id: 's_2', name: 'Káva espresso směs', qty: '3 kg', category: 'Sklad', supplier: 'Pražírna Kolečko', status: 'ordered' },
    { id: 's_3', name: 'Kelímky 300 ml', qty: '200 ks', category: 'Sklad', supplier: 'Obaly Plus', status: 'missing' },
    { id: 's_4', name: 'Citrony', qty: '2 kg', category: 'Bar', supplier: 'Zelenina Novák', status: 'stocked' },
  ];

  // a week off for Eliška next week (exception example)
  s.availabilityOverrides = { [shiftWeek(thisWeek, 1)]: { p_eliska: Object.fromEntries([1, 2, 3].flatMap((d) => [[`${d}:st_r`, 'no'], [`${d}:st_o`, 'no']])) } };

  return s;
}

function shift(t, deltaMin) {
  const [h, m] = t.split(':').map(Number);
  const total = h * 60 + m + deltaMin;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
