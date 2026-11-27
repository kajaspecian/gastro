// Banner that points to the closing screen after PROMO_DELAY_MS on the site.
// Shown once per browser; dismissal is a per-viewer convenience (localStorage via uiGet/uiSet).
import { h, iconBtn, mark } from './ui.js';
import { uiGet, uiSet } from './store.js';
import { PROMO_DELAY_MS } from './config.js';

const ROUTE = 'plna-verze';
const onRoute = () => location.hash.replace(/^#\/?/, '') === ROUTE;

export function startPromo() {
  if (uiGet('promoDismissed', false)) return;
  setTimeout(show, PROMO_DELAY_MS);
}

function dismiss(el) {
  uiSet('promoDismissed', true);
  el.remove();
}

function show() {
  if (uiGet('promoDismissed', false) || onRoute() || document.getElementById('promo')) return;
  const el = h(
    'aside',
    { id: 'promo', class: 'promo no-print', aria: { labelledby: 'promo-h' } },
    h('div', { class: 'promo-mark', aria: { hidden: 'true' } }, mark('draft', 28)),
    h(
      'div',
      { class: 'promo-body' },
      h('p', { class: 'label' }, '// Plná verze'),
      h('p', { class: 'promo-h', id: 'promo-h' }, 'Líbí se vám ukázka? Podívejte se, co umí plná verze pro celý tým.'),
      h(
        'a',
        {
          class: 'btn btn-sm',
          href: `#/${ROUTE}`,
          onclick: () => dismiss(el),
        },
        'Co umí plná verze →',
      ),
    ),
    iconBtn('x', 'Zavřít nabídku', () => dismiss(el), { small: true, class: 'btn-ghost promo-close' }),
  );
  document.body.append(el);
  // hide it if the visitor navigates to the closing screen by themselves
  window.addEventListener('hashchange', function onHash() {
    if (onRoute() && document.body.contains(el)) {
      dismiss(el);
      window.removeEventListener('hashchange', onHash);
    }
  });
}
