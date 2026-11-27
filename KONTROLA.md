# KONTROLA — ruční kontrolní seznam

Před každým nasazením projděte. ✅ = ověřeno automaticky (Playwright, Chromium) 27. 11. 2026 na verzi 0.1.0.
Ostatní body je potřeba projít ručně na skutečném telefonu.

## Mobil
- [x] ✅ Žádný vodorovný posun na 375 px (iPhone SE) na všech 10 obrazovkách.
- [x] ✅ Spodní navigace: Přehled, Rozpis, Docházka, Nákup, Více (zbytek obrazovek).
- [x] ✅ Rozpis se na mobilu přepne na seznam po dnech.
- [ ] Na skutečném iPhonu (Safari) a Androidu (Chrome): tlačítka jdou trefit palcem, klávesnice nepřekrývá formulář.
- [ ] „Přidat na plochu“ na iPhonu: ikona, název „Kavárna“, otevře se bez lišty prohlížeče.

## Tisk / PDF
- [x] ✅ Rozpis týdne: A4 na šířku, světlé pozadí, bez navigace, logo SpecAI, patička „Vytvořeno v ukázce SpecAI · gastro.specai.cz · specai.cz“.
- [x] ✅ Kartičky alergenů: 2 sloupce na A4, každá s „Za správnost alergenů odpovídá provozovatel“.
- [x] ✅ Docházka: měsíční přehled s upozorněním „Orientační výpočet…“.
- [ ] Tisk z Safari a Firefoxu (Firefox neumí pojmenované stránky `@page` → rozpis může vyjít na výšku, pak zvolit na šířku ručně).

## Export / import
- [x] ✅ Záloha JSON obsahuje `generator` s odkazem na gastro.specai.cz.
- [x] ✅ Import zálohy obnoví data, cizí soubor odmítne se srozumitelnou hláškou.
- [x] ✅ CSV: středník, UTF-8 s BOM (otevře se v českém Excelu se správnou diakritikou), ochrana proti vzorcům.
- [x] ✅ .ics pro jednoho člověka, jen schválené směny, časy v Europe/Prague.
- [ ] Otevřít CSV v Excelu a .ics v Google Kalendáři a Apple Kalendáři.

## Smazání dat
- [x] ✅ „Smazat vše“ chce napsat SMAZAT, pak vyčistí localStorage.
- [x] ✅ Ukázková data přes neprázdná data se nejdřív zeptají.

## Offline
- [x] ✅ Po prvním načtení stránka naběhne i bez sítě (service worker).
- [ ] Po vydání nové verze zvednout `CACHE` v `sw.js` a ověřit, že se nová verze načte.

## Limit 6 lidí
- [x] ✅ Sedmý člověk → hláška „V ukázce je limit 6 lidí. Pro větší tým se ozvěte.“ + odkaz Audit zdarma.

## Přístupnost
- [x] ✅ Dostupnosti jdou přepínat klávesnicí (Enter/mezerník), fokus zůstane na buňce.
- [x] ✅ Ikonová tlačítka mají `aria-label`, viditelný fokus (2 px limetka).
- [x] ✅ Barvy podle tokenů manuálu (kontrast AA na `bg` i `panel`).
- [ ] Projít čtečkou obrazovky (VoiceOver) aspoň Rozpis a Docházku.

## Bezpečnost a soukromí
- [x] ✅ CSP `default-src 'self'` bez chyb v konzoli, žádné externí skripty, písma ani cookies.
- [x] ✅ V repu nejsou secrets ani `.env`.

## Obsah
- [ ] Ověřit znění 14 alergenů proti EUR-Lex (příloha II nař. 1169/2011) — z prostředí nebyl EUR-Lex dostupný.
- [ ] Ověřit texty nabídky v patičce (zákoník práce, krátký/dlouhý týden) — jsou to sliby placené verze.
