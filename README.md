# Kavárna – ukázka SpecAI (`gastro.specai.cz`)

Zdarma dostupná ukázka pro malé kavárny: tým, dostupnosti a rozpis směn, docházka,
kalkulačka ceny nápoje, štítky alergenů a nákupní seznam.

- **Bez AI, bez backendu, bez cookies a analytiky.** Vše běží v prohlížeči.
- Data jsou jen v `localStorage` pod klíčem `specai-kavarna:v1`. Export/import JSON, CSV, .ics, tisk/PDF.
- Offline po prvním načtení (service worker `sw.js`).
- Statický web bez build kroku: HTML + CSS + ES moduly. Nasazení na Cloudflare Pages (výstupní složka `/`, build command prázdný).

## Spuštění lokálně

```bash
python3 -m http.server 8080
```

Pak otevřete http://localhost:8080.

## Testy

```bash
node --test
```

Testují algoritmus rozpisu (`js/lib/scheduler.js`), kalkulačku marže (`js/lib/pricing.js`), součty docházky,
CSV, ICS a to, že service worker cachuje všechny soubory. Bez závislostí.

## Kde co je

| Soubor | Co |
|---|---|
| `js/config.js` | odkaz na audit (`AUDIT_URL`), limit lidí, texty „Ukázka SpecAI“ |
| `js/store.js` | localStorage (vše v try/catch), validace a import zálohy |
| `js/lib/` | čisté funkce bez DOM (rozpis, ceny, docházka, data, CSV, ICS, alergeny) |
| `js/screens/` | jednotlivé obrazovky |
| `css/app.css`, `css/print.css` | design Hledáček, tiskové styly |
| `_headers` | CSP a bezpečnostní hlavičky pro Cloudflare Pages |
| `NAVRH.md` | návrh, rozhodnutí a TODO pro placenou verzi |
| `KONTROLA.md` | ruční kontrolní seznam |

Při každém vydání zvedněte `CACHE` v `sw.js` a `APP_VERSION` v `js/config.js`.

Písma: SIL OFL, viz `licenses/`.
