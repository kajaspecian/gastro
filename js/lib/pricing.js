// Drink cost & margin calculator. Pure functions, all money in CZK.
// Ingredient prices are entered WITHOUT VAT (net). The sale price can be entered
// with or without VAT; the VAT rate is always typed in by the user (never hard-coded).
// Margin = (net price − cost) / net price  (share of profit in the net price).

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export function unitCost(ingredient) {
  const size = Number(ingredient?.packSize);
  const price = Number(ingredient?.packPrice);
  if (!(size > 0) || !(price >= 0)) return null;
  return price / size;
}

/** Cost of one drink. Returns { cost, missing: [ingredientId] } */
export function drinkCost(drink, ingredients) {
  const byId = new Map((ingredients || []).map((i) => [i.id, i]));
  let cost = 0;
  const missing = [];
  for (const item of drink?.items || []) {
    const ing = byId.get(item.ingredientId);
    const u = ing ? unitCost(ing) : null;
    const qty = Number(item.qty);
    if (u === null || !(qty >= 0)) {
      missing.push(item.ingredientId);
      continue;
    }
    cost += u * qty;
  }
  return { cost: round2(cost), missing };
}

export function validVat(rate) {
  const r = Number(rate);
  return rate !== null && rate !== '' && rate !== undefined && Number.isFinite(r) && r >= 0 && r < 100;
}

export function netFromGross(gross, vatRate) {
  return gross / (1 + Number(vatRate) / 100);
}

export function grossFromNet(net, vatRate) {
  return net * (1 + Number(vatRate) / 100);
}

/** Margin in % from cost and net price. */
export function marginPct(cost, netPrice) {
  if (!(netPrice > 0)) return null;
  return round2(((netPrice - cost) / netPrice) * 100);
}

/** Net price needed for a target margin. */
export function netPriceForMargin(cost, targetMarginPct) {
  const m = Number(targetMarginPct);
  if (!Number.isFinite(m) || m >= 100) return null;
  return cost / (1 - m / 100);
}

/**
 * Full evaluation of a drink.
 * drink.mode: "price" (salePrice given) | "margin" (targetMarginPct given)
 * drink.priceIncludesVat: salePrice / result shown with VAT
 * drink.vatRate: number typed by the user
 */
export function evaluateDrink(drink, ingredients) {
  const { cost, missing } = drinkCost(drink, ingredients);
  const hasVat = validVat(drink.vatRate);
  const res = { cost, missing, net: null, gross: null, marginPct: null, profit: null, error: null };

  if (drink.mode === 'margin') {
    const net = netPriceForMargin(cost, drink.targetMarginPct);
    if (net === null) {
      res.error = 'Marže musí být menší než 100 %.';
      return res;
    }
    res.net = round2(net);
    res.marginPct = round2(Number(drink.targetMarginPct));
    if (hasVat) res.gross = round2(grossFromNet(net, drink.vatRate));
  } else {
    const price = Number(drink.salePrice);
    if (!(price > 0)) {
      res.error = 'Zadejte prodejní cenu.';
      return res;
    }
    if (drink.priceIncludesVat) {
      if (!hasVat) {
        res.error = 'Cena je s DPH: zadejte sazbu DPH.';
        res.gross = round2(price);
        return res;
      }
      res.gross = round2(price);
      res.net = round2(netFromGross(price, drink.vatRate));
    } else {
      res.net = round2(price);
      if (hasVat) res.gross = round2(grossFromNet(price, drink.vatRate));
    }
    res.marginPct = marginPct(cost, res.net);
  }
  res.profit = round2(res.net - cost);
  return res;
}

/** Sort helper for the overview table. */
export function sortByMargin(rows, dir = 'desc') {
  const k = dir === 'asc' ? 1 : -1;
  return rows.slice().sort((a, b) => {
    const ma = a.marginPct ?? -Infinity;
    const mb = b.marginPct ?? -Infinity;
    if (ma === mb) return String(a.name).localeCompare(String(b.name), 'cs');
    return (ma - mb) * k;
  });
}
