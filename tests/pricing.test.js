import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitCost, drinkCost, evaluateDrink, marginPct, netPriceForMargin, sortByMargin } from '../js/lib/pricing.js';

const ingredients = [
  { id: 'kava', packSize: 1000, packPrice: 690 }, // 0.69 Kč/g
  { id: 'mleko', packSize: 1000, packPrice: 24 }, // 0.024 Kč/ml
  { id: 'kelimek', packSize: 50, packPrice: 160 }, // 3.2 Kč/ks
];
const capp = { items: [{ ingredientId: 'kava', qty: 18 }, { ingredientId: 'mleko', qty: 150 }, { ingredientId: 'kelimek', qty: 1 }] };

test('unit cost and invalid packs', () => {
  assert.equal(unitCost(ingredients[0]), 0.69);
  assert.equal(unitCost({ packSize: 0, packPrice: 10 }), null);
});

test('drink cost sums the recipe and reports missing ingredients', () => {
  assert.deepEqual(drinkCost(capp, ingredients), { cost: 19.22, missing: [] }); // 12.42 + 3.6 + 3.2
  assert.deepEqual(drinkCost({ items: [{ ingredientId: 'x', qty: 1 }] }, ingredients).missing, ['x']);
});

test('margin from net price, and price from margin', () => {
  assert.equal(marginPct(25, 100), 75);
  assert.equal(netPriceForMargin(25, 75), 100);
  assert.equal(netPriceForMargin(25, 100), null);
  assert.equal(marginPct(10, 0), null);
});

test('price mode without VAT', () => {
  const r = evaluateDrink({ ...capp, mode: 'price', salePrice: 70, priceIncludesVat: false, vatRate: null }, ingredients);
  assert.equal(r.net, 70);
  assert.equal(r.gross, null);
  assert.equal(r.profit, 50.78);
  assert.equal(r.marginPct, 72.54);
});

test('price mode with VAT requires a user-entered rate', () => {
  const noRate = evaluateDrink({ ...capp, mode: 'price', salePrice: 79, priceIncludesVat: true, vatRate: '' }, ingredients);
  assert.match(noRate.error, /sazbu DPH/);
  const r = evaluateDrink({ ...capp, mode: 'price', salePrice: 121, priceIncludesVat: true, vatRate: 21 }, ingredients);
  assert.equal(r.net, 100);
  assert.equal(r.marginPct, 80.78);
});

test('margin mode computes net and gross price', () => {
  const r = evaluateDrink({ items: [{ ingredientId: 'kava', qty: 100 }], mode: 'margin', targetMarginPct: 69, vatRate: 10 }, ingredients);
  // cost 69 → net 222.58 → gross 244.84
  assert.equal(r.cost, 69);
  assert.equal(r.net, 222.58);
  assert.equal(r.gross, 244.84);
  assert.equal(r.marginPct, 69);
});

test('sorting by margin puts unknown margins last', () => {
  const rows = [{ name: 'A', marginPct: 50 }, { name: 'B', marginPct: null }, { name: 'C', marginPct: 80 }];
  assert.deepEqual(sortByMargin(rows).map((r) => r.name), ['C', 'A', 'B']);
  assert.deepEqual(sortByMargin(rows, 'asc').map((r) => r.name), ['B', 'A', 'C']);
});
