// App shell: header, navigation, router, footer CTA.
import { h, mark, icon } from './ui.js';
import { upsellBox } from './upsell.js';
import { startPromo } from './promo.js';
import { load, subscribe, storageOk, storageError } from './store.js';
import { AUDIT_URL, BUY_URL, SPECAI_URL, DEMO_NOTE, EXPORT_CREDIT, APP_VERSION } from './config.js';

import * as dashboard from './screens/dashboard.js';
import * as team from './screens/team.js';
import * as operations from './screens/operations.js';
import * as availability from './screens/availability.js';
import * as schedule from './screens/schedule.js';
import * as attendance from './screens/attendance.js';
import * as pricing from './screens/pricing.js';
import * as allergens from './screens/allergens.js';
import * as shopping from './screens/shopping.js';
import * as data from './screens/data.js';
import * as full from './screens/full.js';

export const ROUTES = [
  { path: '', n: '00', title: 'Přehled', short: 'Přehled', icon: 'home', desc: 'Dnešní směny, kdo chybí, co dokoupit.', mod: dashboard, mobile: true },
  { path: 'tym', n: '01', title: 'Tým', short: 'Tým', icon: 'users', desc: 'Lidé, role a sazby.', mod: team },
  { path: 'provoz', n: '02', title: 'Provoz a směny', short: 'Provoz', icon: 'store', desc: 'Otevírací doba a typy směn.', mod: operations },
  { path: 'dostupnosti', n: '03', title: 'Dostupnosti', short: 'Kdo může', icon: 'avail', desc: 'Kdo kdy může a nemůže.', mod: availability },
  { path: 'rozpis', n: '04', title: 'Rozpis směn', short: 'Rozpis', icon: 'calendar', desc: 'Návrh a schválení týdne.', mod: schedule, mobile: true },
  { path: 'dochazka', n: '05', title: 'Docházka', short: 'Docházka', icon: 'clock', desc: 'Příchody, odchody, měsíční přehled.', mod: attendance, mobile: true },
  { path: 'kalkulacka', n: '06', title: 'Kalkulačka ceny', short: 'Ceny', icon: 'calc', desc: 'Náklad a marže nápojů.', mod: pricing },
  { path: 'alergeny', n: '07', title: 'Alergeny', short: 'Alergeny', icon: 'tag', desc: 'Kartičky a řádky do menu.', mod: allergens },
  { path: 'nakup', n: '08', title: 'Nákupní seznam', short: 'Nákup', icon: 'cart', desc: 'Co dokoupit a u koho.', mod: shopping, mobile: true },
  { path: 'data', n: '09', title: 'Data a záloha', short: 'Data', icon: 'download', desc: 'Záloha, import, smazání.', mod: data },
  { path: 'plna-verze', n: '10', title: 'Plná verze', short: 'Plná verze', icon: 'star', desc: 'Co umí verze pro celý tým.', mod: full },
];

const root = document.getElementById('app');
let moreOpen = false;

function currentRoute() {
  const p = location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTES.find((r) => r.path === p) || ROUTES[0];
}

export function go(path) {
  location.hash = `#/${path}`;
}

function header(route) {
  return h(
    'header',
    { class: 'topbar' },
    h(
      'div',
      { class: 'topbar-in' },
      h('a', { class: 'brand', href: '#/', aria: { label: 'SpecAI – ukázka pro kavárny, přehled' } }, mark('approved', 24), h('span', { class: 'wordmark' }, 'SPECAI'), h('span', { class: 'brand-sub' }, '/ gastro')),
      h('p', { class: 'demo-badge', role: 'note' }, DEMO_NOTE),
      // hidden on [10]: that screen has its own single call to action
      route.path === 'plna-verze' ? null : h('a', { class: 'btn btn-sm btn-primary buy-btn', href: BUY_URL, target: '_blank', rel: 'noopener' }, 'Chci plnou verzi →'),
    ),
    !storageOk() ? h('p', { class: 'store-warn', role: 'alert' }, storageError() || 'Data se neukládají.') : null,
  );
}

function nav(active) {
  const link = (r, cls) =>
    h(
      'li',
      { class: cls },
      h('a', { href: `#/${r.path}`, aria: r === active ? { current: 'page' } : null, onclick: () => (moreOpen = false) }, icon(r.icon), h('span', { class: 'n' }, r.n), h('span', { class: 't' }, r.short)),
    );
  const moreActive = !active.mobile;
  return [
    h(
      'nav',
      { class: 'nav', aria: { label: 'Hlavní navigace' } },
      h(
        'ul',
        { class: 'nav-list' },
        ROUTES.map((r) => link(r, r.mobile ? '' : 'desk-only')),
        h(
          'li',
          { class: 'mob-only' },
          h(
            'button',
            {
              type: 'button',
              class: 'nav-more',
              id: 'nav-more',
              aria: { expanded: moreOpen, controls: 'more-sheet', current: moreActive ? 'page' : null },
              onclick: () => {
                moreOpen = !moreOpen;
                render();
                if (moreOpen) document.querySelector('#more-sheet a')?.focus();
              },
            },
            icon(moreOpen ? 'x' : 'grid'),
            h('span', { class: 't' }, 'Vše'),
          ),
        ),
      ),
    ),
    h(
      'div',
      { id: 'more-sheet', class: 'more-sheet', hidden: !moreOpen, role: 'dialog', aria: { label: 'Všechny obrazovky' } },
      h('p', { class: 'label' }, '// Všechny obrazovky'),
      h(
        'div',
        { class: 'more-grid' },
        ROUTES.map((r) =>
          h(
            'a',
            { href: `#/${r.path}`, class: ['more-item', r.path === 'plna-verze' && 'more-full'], aria: r === active ? { current: 'page' } : null, onclick: () => (moreOpen = false) },
            icon(r.icon),
            h('span', { class: 'more-t' }, r.title),
            h('span', { class: 'more-d' }, r.desc),
          ),
        ),
      ),
    ),
  ];
}

function footer() {
  return h(
    'footer',
    { class: 'site-foot' },
    h(
      'div',
      { class: 'site-foot-in' },
      h(
        'section',
        { class: 'cta', aria: { labelledby: 'cta-h' } },
        h('p', { class: 'label' }, '// SpecAI na míru'),
        h('h2', { id: 'cta-h' }, 'Potřebujete víc než ukázku?'),
        h('p', { class: 'muted' }, 'Tahle ukázka běží jen ve vašem prohlížeči a pro jednoho vedoucího. Pro kavárny a restaurace stavím systémy na míru, které ohlídají i to, co tabulka neuhlídá:'),
        h(
          'ul',
          null,
          h('li', null, h('strong', null, 'Rozpis podle zákoníku práce. '), 'Odpočinek mezi směnami aspoň 11 hodin, v týdnu aspoň 35 hodin, směna nejvýš 12 hodin, přestávka nejpozději po 6 hodinách práce.'),
          h('li', null, h('strong', null, 'Krátký a dlouhý týden. '), 'Nerovnoměrné rozvržení pracovní doby a hlídání fondu pracovní doby za celé vyrovnávací období.'),
          h('li', null, h('strong', null, 'Dohodáři. '), 'Limity hodin u DPP a DPČ a rozvrh směn nejpozději 3 dny předem.'),
          h('li', null, h('strong', null, 'Účty pro zaměstnance. '), 'Každý má vlastní přihlášení a vidí jen své směny a hodiny.'),
          h('li', null, h('strong', null, 'Propojený ekosystém. '), 'Rozpis, docházka, mzdy, ceny, alergeny i nákup na sebe navazují. Jedna změna se propíše všude.'),
          h('li', null, h('strong', null, 'Osobní kalendář každého zaměstnance. '), 'Každý zadá dostupnost ze svého telefonu a schválené směny se mu samy propíšou do kalendáře.'),
          h('li', null, h('strong', null, 'Podklady pro mzdy. '), 'Docházka s příplatky jako podklad pro mzdovou účetní.'),
        ),
        h('div', { class: 'row' }, h('a', { class: 'btn', href: AUDIT_URL, target: '_blank', rel: 'noopener' }, 'Kontaktovat SpecAI →'), h('a', { href: '#/plna-verze' }, 'Co všechno umí plná verze')),
      ),
      h(
        'div',
        { class: 'foot-meta' },
        h('span', null, DEMO_NOTE + '.'),
        h('span', null, 'Bez cookies, bez analytiky, bez AI.'),
        h('a', { href: SPECAI_URL, target: '_blank', rel: 'noopener' }, 'SpecAI · specai.cz'),
        h('a', { href: 'licenses/README.txt' }, 'Licence písem (SIL OFL)'),
        h('span', { class: 'mono' }, `v${APP_VERSION}`),
      ),
    ),
  );
}

let lastPath = null;

function render() {
  const route = currentRoute();
  // remember focus to restore it after a re-render (inputs keep their place)
  const act = document.activeElement;
  const focusId = act && act.id ? act.id : null;
  const sel = act && 'selectionStart' in act ? [act.selectionStart, act.selectionEnd] : null;
  const scrollY = window.scrollY;

  const ctx = { go, rerender: render };
  let content;
  try {
    content = route.mod.render(ctx);
  } catch (e) {
    console.error(e);
    content = h('div', { class: 'empty', role: 'alert' }, 'Tahle obrazovka narazila na chybu. Zkuste stáhnout zálohu na obrazovce Data a stránku obnovit.');
  }

  root.replaceChildren(
    ...[
    header(route),
    h('div', { class: 'shell' }, nav(route), h('main', { id: 'main', tabindex: '-1' }, content, route.path === 'plna-verze' ? null : upsellBox(route.path))),
    route.path === 'plna-verze' ? null : footer(),
    h('div', { class: 'print-only print-foot' }, EXPORT_CREDIT),
    ].filter(Boolean),
  );
  document.title = `${route.title} · Kavárna – ukázka SpecAI`;

  if (lastPath !== route.path) {
    if (lastPath !== null) {
      window.scrollTo(0, 0);
      document.getElementById('main').focus({ preventScroll: true });
    }
    lastPath = route.path;
  } else {
    window.scrollTo(0, scrollY);
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) {
        el.focus({ preventScroll: true });
        if (sel && 'setSelectionRange' in el) {
          try {
            el.setSelectionRange(sel[0], sel[1]);
          } catch {
            /* not a text input */
          }
        }
      }
    }
  }
}

window.addEventListener('hashchange', () => {
  moreOpen = false;
  render();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && moreOpen) {
    moreOpen = false;
    render();
    document.getElementById('nav-more')?.focus();
  }
});
window.addEventListener('afterprint', () => delete document.documentElement.dataset.print);

load();
subscribe(() => render());
render();
startPromo();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {
      /* offline mode is optional */
    });
    // a new release took over → reload once so nobody keeps looking at the old version
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    });
  });
}
