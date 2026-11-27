# TODO

Úkoly, které vznikly při práci na gastro ukázce. Co patří do placené verze gastro, je v `NAVRH.md`, sekce 12.

## Mimo tento projekt (jiná repa — tady jen poznámka)

- [ ] **Web specai.cz:** sekce Ukázky s odkazy na všechny tři ukázky:
  - Transkript
  - Gastro (gastro.specai.cz)
  - Faktury (faktury.specai.cz)
- [ ] **Transkript:**
  - přepis půjde udělat bez přihlášení,
  - zápis ze schůzky až po přihlášení,
  - u zápisu poznámka, že AI při jeho tvorbě opraví případné chyby ze surového přepisu.

## Gastro ukázka

- [ ] **Mobil předělat od základu (mobile-first, ne přeskládaný desktop).** Podle Káji to na telefonu vypadá jako „přeházená verze pro počítače“. Směr:
  - navrhnout obrazovky nejdřív pro telefon (palec, jedna ruka, za barem) a desktop odvodit z nich,
  - méně prvků na obrazovce, jedna hlavní akce dole na dosah palce,
  - formuláře jako krokové listy (bottom sheet) místo dlouhých stránek,
  - seznamy místo tabulek, větší dotykové plochy, žádné rozbalovací selecty v rozpisu,
  - před stavbou udělat nejdřív návrh 2–3 klíčových obrazovek (Přehled, Rozpis, Docházka) ke schválení.
- [ ] Projít ruční body v `KONTROLA.md` na skutečném iPhonu a Androidu.
- [ ] Kartičky alergenů v tisku zmenšit o 1 %, jinak přetékají z papíru (A4). Týká se `css/print.css`, pravidla `.al-print .al-cards` a `.al-card`.
