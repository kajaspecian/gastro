// "Co vám přinese plná verze?" — one box per screen, plus the audit strip.
// Edit the texts here; links come from config.js.
import { h } from './ui.js';
import { AUDIT_URL, BUY_URL } from './config.js';

export const UPSELL = {
  '': [
    'Ranní souhrn do telefonu: kdo dnes slouží, kdo chybí a co dokoupit, ještě než přijdete.',
    'Týdenní přehled hodin a nákladů na personál.',
    'Přehled pro víc provozoven na jednom místě.',
  ],
  tym: [
    'Neomezený počet lidí a víc provozoven.',
    'Každý má vlastní přihlášení a vidí jen své směny a hodiny.',
    'Úvazky HPP, DPP a DPČ s hlídáním limitů hodin.',
  ],
  provoz: [
    'Krátký a dlouhý týden: nerovnoměrné rozvržení pracovní doby.',
    'Hlídání fondu pracovní doby za celé vyrovnávací období.',
    'Státní svátky a sezónní otevírací doba v kalendáři.',
  ],
  dostupnosti: [
    'Každý zaměstnanec zadá dostupnost sám ze svého telefonu.',
    'Žádosti o volno a dovolenou se schválením vedoucím.',
    'Připomínka těm, kdo dostupnost ještě nevyplnili.',
  ],
  rozpis: [
    'Rozpis hlídá zákoník práce: odpočinek 11 hodin mezi směnami, 35 hodin v týdnu, směna nejvýš 12 hodin, přestávka po 6 hodinách.',
    'U dohodářů rozvrh nejpozději 3 dny předem a limity hodin.',
    'Schválené směny se každému samy propíšou do osobního kalendáře v telefonu.',
    'Výměna směn mezi kolegy se schválením a upozorněním.',
  ],
  dochazka: [
    'Příchod a odchod přes tablet u baru nebo vlastní telefon.',
    'Příplatky za víkend, svátek a noc spočítané automaticky.',
    'Podklady pro mzdovou účetní jedním exportem.',
  ],
  kalkulacka: [
    'Hlídání marže u celého menu: hned vidíte, které nápoje vydělávají nejmíň.',
    'Upozornění, když dodavatel zdraží surovinu a marže klesne.',
    'Přepočet celého ceníku jedním kliknutím.',
  ],
  alergeny: [
    'Kartičky a menu ve vaší grafice podle vašeho grafického manuálu: logo, barvy, písma.',
    'Alergeny se doplní samy z receptur, nic se nepřepisuje ručně.',
    'Menu v angličtině a němčině a QR kód na stůl.',
  ],
  nakup: [
    'Sdílený seznam pro celý tým: kdo si všimne, ten zapíše.',
    'Sklad s minimálními zásobami a upozorněním, když něco dochází.',
    'Objednávka rovnou dodavateli e-mailem.',
  ],
  data: [
    'Data bezpečně v cloudu v EU, automatické zálohy.',
    'Přístup z více zařízení najednou: telefon u baru, počítač v kanceláři.',
    'Export pro účetní a mzdy bez přepisování.',
  ],
};

export function upsellBox(path) {
  const items = UPSELL[path] || UPSELL[''];
  return h(
    'aside',
    { class: 'upsell no-print', aria: { labelledby: `up-h-${path || 'home'}` } },
    h('p', { class: 'label' }, '// Plná verze'),
    h('h2', { class: 'h-card', id: `up-h-${path || 'home'}` }, 'Co vám přinese plná verze?'),
    h('ul', null, items.map((t) => h('li', null, t))),
    h(
      'div',
      { class: 'upsell-foot' },
      h('a', { class: 'btn btn-sm', href: BUY_URL, target: '_blank', rel: 'noopener' }, 'Chci plnou verzi →'),
      h('span', { class: 'faint small' }, 'Chcete to sdílené pro celý tým a napojené na mzdy? ', h('a', { href: AUDIT_URL, target: '_blank', rel: 'noopener' }, 'Audit zdarma →')),
    ),
  );
}
