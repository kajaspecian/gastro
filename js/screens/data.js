// [09] Data: backup, import, sample data, delete everything.
import { h, btn, screenHead, card, toast, confirmDialog, download, field } from '../ui.js';
import { getState, update, replaceState, clearAll, exportJSON, validate, usedBytes, storageOk } from '../store.js';
import { buildDemoState } from '../demo-data.js';
import { todayLocal } from '../lib/dates.js';

export function render() {
  const s = getState();
  const kb = Math.max(1, Math.round(usedBytes() / 1024));
  const cafeName = h('input', { id: 'cafe-name', class: 'input', type: 'text', maxlength: '60', value: s.cafe.name, placeholder: 'Název kavárny', onchange: (e) => update((st) => (st.cafe.name = e.target.value.trim())) });
  const file = h('input', { id: 'import-file', type: 'file', accept: 'application/json,.json', class: 'sr-only', onchange: (e) => importFile(e.target.files[0], e.target) });

  return h(
    'div',
    { class: 'stack' },
    screenHead(9, 'Data a záloha', 'Vaše data, váš prohlížeč', 'Nic se neodesílá na server. Když vymažete data prohlížeče nebo změníte telefon, data zmizí. Proto si dělejte zálohy.'),
    h(
      'div',
      { class: 'grid-2' },
      card(
        h('h2', { class: 'h-card' }, 'Záloha'),
        h('p', { class: 'small muted' }, `Teď zabírají data asi ${kb} kB. ${storageOk() ? 'Ukládají se do tohoto prohlížeče.' : 'Prohlížeč je teď neukládá!'}`),
        h('div', { class: 'row' }, btn('Stáhnout zálohu (JSON)', () => {
          download(`specai-kavarna-zaloha-${todayLocal()}.json`, exportJSON(), 'application/json');
          toast('Záloha stažena.', 'ok');
        }, { primary: true, icon: 'download' }), h('label', { for: 'import-file', class: 'btn', tabindex: '0', onkeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), file.click()) }, 'Nahrát zálohu'), file),
        h('p', { class: 'hint', style: { 'margin-top': '12px' } }, 'Na iPhonu může Safari data webu smazat, když stránku delší dobu neotevřete. Pomůže přidat stránku na plochu (Sdílet → Přidat na plochu) a občas stáhnout zálohu.'),
      ),
      card(h('h2', { class: 'h-card' }, 'Kavárna'), field('Název (objeví se v tisku a exportech)', cafeName)),
      card(
        h('h2', { class: 'h-card' }, 'Ukázková data'),
        h('p', { class: 'small muted' }, 'Smyšlená „Kavárna Na Rohu“ s pěti lidmi, rozpisem, docházkou, nápoji, alergeny a nákupem. Přepíše vaše současná data.'),
        btn('Naplnit ukázkovými daty', async () => {
          const has = s.people.length || s.drinks.length || s.products.length || s.shopping.length;
          if (has && !(await confirmDialog({ title: 'Přepsat současná data?', text: 'Ukázková data nahradí všechno, co tu teď máte. Doporučuji nejdřív stáhnout zálohu.', confirmLabel: 'Přepsat' }))) return;
          replaceState(buildDemoState());
          toast('Ukázková data jsou nahraná.', 'ok');
        }),
      ),
      card(
        h('h2', { class: 'h-card' }, 'Smazat vše'),
        h('p', { class: 'small muted' }, 'Smaže všechna data této ukázky z tohoto prohlížeče. Nejde to vrátit.'),
        btn('Smazat vše', async () => {
          const ok = await confirmDialog({ title: 'Opravdu smazat všechna data?', text: 'Smažu tým, rozpisy, docházku, nápoje, alergeny i nákupní seznam z tohoto prohlížeče.', confirmLabel: 'Smazat vše', danger: true, requireWord: 'SMAZAT' });
          if (!ok) return;
          clearAll();
          toast('Všechno smazáno.', 'ok');
        }, { danger: true, icon: 'trash' }),
      ),
    ),
  );
}

async function importFile(f, input) {
  if (!f) return;
  try {
    if (f.size > 5 * 1024 * 1024) throw new Error('Soubor je moc velký.');
    const obj = JSON.parse(await f.text());
    const v = validate(obj);
    if (!v.ok) throw new Error(v.error);
    const ok = await confirmDialog({ title: 'Nahrát zálohu?', text: `Záloha nahradí současná data (${v.state.people.length} lidí, ${Object.keys(v.state.schedules).length} týdnů rozpisu, ${v.state.attendance.length} záznamů docházky).`, confirmLabel: 'Nahrát' });
    if (ok) {
      replaceState(v.state);
      toast('Záloha nahrána.', 'ok');
    }
  } catch (e) {
    toast(e instanceof SyntaxError ? 'Soubor není platný JSON.' : e.message || 'Zálohu se nepodařilo nahrát.', 'error');
  } finally {
    input.value = '';
  }
}
