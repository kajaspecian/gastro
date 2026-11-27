# NÁVRH — Ukázkový portál pro kavárny (`gastro.specai.cz`)

> Fáze 0 schválena (GO 27. 11. 2026). Rozhodnutí jsou v sekci 11, seznam pro placenou verzi v sekci 12.

---

## 1. Principy (shrnutí zadání, jak ho chápu)

- Čistě statický web: HTML + CSS + vanilla JS v ES modulech, **žádný build krok**, žádné závislosti v runtime.
- Data jen v `localStorage` pod jedním klíčem s verzí `specai-kavarna:v1`. Každé čtení i zápis jde přes jeden modul `store.js` s try/catch. Když úložiště nefunguje (anonymní okno, plné úložiště), aplikace jede dál v paměti a ukáže lištu „Data se neukládají“.
- Žádné cookies, žádné skripty třetích stran, žádné CDN. Fonty jsou self-hosted.
- Offline: service worker s cache-first pro statické soubory a s verzí cache, kterou zvedám při každém vydání.
- V hlavičce i patičce je vždy text **„Ukázka SpecAI – data máte jen ve svém prohlížeči“**.
- Odkaz na audit je na jednom místě: `js/config.js` → `AUDIT_URL = "https://specai.cz/#kontakt"` (kotva `#audit` na specai.cz neexistuje, tlačítko „Audit zdarma“ tam vede na `#kontakt`).

---

## 2. Struktura repa

```
gastro/   (repo kajaspecian/gastro)
├── index.html              # jediná stránka (SPA s hash routerem: #/tym, #/rozpis …)
├── manifest.webmanifest    # „přidat na plochu“ na mobilu
├── sw.js                   # service worker (offline)
├── _headers                # Cloudflare Pages: CSP, no-referrer, cache
├── css/
│   ├── tokens.css          # barvy, písma, rozestupy (design Hledáček)
│   ├── base.css            # reset, typografie, formuláře, tlačítka
│   ├── layout.css          # hlavička, navigace, mobil/desktop
│   ├── modules.css         # styly jednotlivých obrazovek
│   └── print.css           # tisk: světlé pozadí, bez navigace, A4
├── fonts/                  # woff2: Hubot Sans, Mona Sans, JetBrains Mono
├── licenses/               # OFL.txt pro každý font + README s původem
├── js/
│   ├── app.js              # start, router, vykreslení layoutu
│   ├── config.js           # AUDIT_URL, limity ukázky, verze
│   ├── store.js            # localStorage wrapper, migrace, export/import
│   ├── ui.js               # malé helpery (h(), toast, confirm dialog, focus trap)
│   ├── lib/                # ČISTÉ FUNKCE bez DOM → testovatelné v Node
│   │   ├── scheduler.js    # algoritmus „Navrhnout rozpis“
│   │   ├── pricing.js      # náklad, marže, DPH
│   │   ├── attendance.js   # součty docházky, plán × skutečnost
│   │   ├── dates.js        # ISO týdny, časy, Europe/Prague
│   │   ├── csv.js          # export CSV (středník, BOM kvůli Excelu)
│   │   ├── ics.js          # export .ics (RFC 5545)
│   │   └── allergens.js    # pevný seznam 14 alergenů EU
│   ├── screens/
│   │   ├── dashboard.js
│   │   ├── team.js
│   │   ├── schedule.js     # nastavení provozu + dostupnosti + rozpis
│   │   ├── attendance.js
│   │   ├── pricing.js
│   │   ├── allergens.js
│   │   ├── shopping.js
│   │   └── data.js         # záloha, import, ukázková data, smazání
│   └── demo-data.js        # „Kavárna Na Rohu“
├── tests/
│   ├── scheduler.test.js   # min. 8 případů
│   ├── pricing.test.js
│   └── attendance.test.js  # spouští se `node --test`
├── worker/                 # AŽ VE FÁZI 2, po GO (kontaktní formulář)
├── NAVRH.md
├── KONTROLA.md             # ruční kontrolní seznam
└── README.md
```

`package.json` bude jen kvůli `"type": "module"` a skriptu `test` a nebude mít žádné závislosti. Playwright na screenshoty běží z mého prostředí, do repa nepatří.

---

## 3. Datový model (`localStorage["specai-kavarna:v1"]`)

Jeden JSON objekt. Výhoda: atomický export/import a jednoduchá migrace na `v2`.

```jsonc
{
  "schema": "specai-kavarna",
  "version": 1,
  "updatedAt": "2026-11-27T10:00:00Z",

  "cafe": { "name": "Kavárna Na Rohu", "currency": "CZK", "vatRates": [12, 21] },
  //  vatRates: uživatel zadává sám, výchozí je PRÁZDNÉ pole (nic natvrdo)

  // ── 1. Tým ───────────────────────────────────────
  "people": [
    { "id": "p_ab12", "name": "Jana", "role": "barista",   // barista | kuchar | vedouci
      "hourlyRate": 190, "color": "#7AA2FF", "active": true }
  ],                                                       // max 6 (config.LIMITS.people)

  // ── 2. Provoz, dostupnosti, rozpis ───────────────
  "operations": {
    "openingHours": {                 // klíč = ISO den 1–7 (Po–Ne), null = zavřeno
      "1": { "open": "07:00", "close": "19:00" }, "7": null
    },
    "shiftTypes": [
      { "id": "st_r", "name": "Ranní",     "start": "07:00", "end": "13:00", "needed": 2 },
      { "id": "st_o", "name": "Odpolední", "start": "13:00", "end": "19:00", "needed": 2 },
      { "id": "st_c", "name": "Celodenní", "start": "07:00", "end": "19:00", "needed": 0 }
    ],
    "neededOverrides": { "6:st_r": 3 }   // volitelně: jiný počet pro konkrétní den
  },

  "availability": {                      // týdenní šablona, platí pro každý týden
    "p_ab12": { "1:st_r": "yes", "1:st_o": "no", "2:st_r": "prefer_not" }
  },                                     // chybějící buňka = "yes"
  "availabilityOverrides": {             // výjimky pro konkrétní týden (dovolená)
    "2026-W49": { "p_ab12": { "3:st_r": "no" } }
  },

  "schedules": {
    "2026-W49": {
      "generatedAt": "…",
      "assignments": [
        { "id": "a_1", "day": 1, "shiftTypeId": "st_r", "personId": "p_ab12",
          "status": "draft" }            // draft (čárkovaně) | approved (plná limetka)
      ],
      "unfilled": [ { "day": 1, "shiftTypeId": "st_o", "missing": 1 } ],
      "warnings": [ { "type": "soft_violation", "personId": "p_ab12", "day": 2, "shiftTypeId": "st_r" } ]
    }
  },

  // ── 3. Docházka ──────────────────────────────────
  "attendance": [
    { "id": "t_1", "personId": "p_ab12", "date": "2026-12-01",
      "in": "06:55", "out": "13:10", "breakMin": 20, "note": "" }
  ],                                     // out = null → člověk je právě v práci

  // ── 4. Kalkulačka ────────────────────────────────
  "ingredients": [
    { "id": "i_kava", "name": "Káva zrnková", "unit": "g",   // g | ml | ks
      "packSize": 1000, "packPrice": 690 }                   // cena za balení bez DPH
  ],
  "drinks": [
    { "id": "d_capp", "name": "Cappuccino",
      "items": [ { "ingredientId": "i_kava", "qty": 18 } ],
      "mode": "price",                   // price (zadaná prodejní cena) | margin (zadaná marže)
      "salePrice": 75, "targetMarginPct": null,
      "priceIncludesVat": true, "vatRate": 12 }
  ],

  // ── 5. Alergeny ──────────────────────────────────
  "products": [
    { "id": "pr_1", "name": "Mrkvový dort", "allergens": [1, 3, 7, 8], "note": "" }
  ],

  // ── 6. Nákupní seznam ────────────────────────────
  "shopping": [
    { "id": "s_1", "name": "Mléko 3,5 %", "qty": "12 l", "category": "sklad",
      "supplier": "Makro", "status": "missing" }  // missing | ordered | stocked
  ],
  "frequentItems": [ { "name": "Mléko 3,5 %", "category": "sklad", "supplier": "Makro" } ]
}
```

Další klíč `specai-kavarna:ui` drží drobnosti (vybraný týden, rozbalené sekce). Když se smaže, nic se nestane.

**Import** ověří `schema`, `version` a typy polí. Zálohu s vyšší verzí odmítne a starší proženě migrací. Před přepsáním se zeptá a nabídne stáhnout zálohu současného stavu.

---

## 4. Algoritmus rozpisu (`lib/scheduler.js`)

Čistá funkce `proposeSchedule({ people, shiftTypes, openingHours, needed, availability, locked })` → `{ assignments, unfilled, warnings, hoursByPerson }`.

1. Sestavím sloty den × typ směny × potřebný počet. Vynechám zavřené dny a směny mimo otevírací dobu.
2. Ručně schválené přiřazení (`approved`) se zamkne a nepřepisuje. Algoritmus doplní jen zbytek.
3. Sloty seřadím od nejhůř obsaditelných (nejméně kandidátů), aby se úzká místa řešila první.
4. Kandidát pro slot musí splnit tvrdé podmínky:
   - není `no`,
   - ten den už nemá časově překrývající se směnu,
   - je aktivní.
5. Ze zbylých vyberu člověka s nejnižším skóre: `přidělené hodiny + 1000 × (prefer_not ? 1 : 0)`. „Raději ne“ se tedy použije jen tehdy, když není nikdo jiný. Remízu rozhodne pořadí v týmu (stabilní, deterministické).
6. Když nikdo nevyhovuje → `unfilled`. Při použití „raději ne“ → `warnings`.
7. Stejný vstup dá vždy stejný výstup. Žádný `Math.random`, žádné `Date.now` uvnitř funkce.

Je to hladový algoritmus, ne optimální řešitel. Na 6 lidí a 14–21 slotů týdně to bohatě stačí. Optimalizace (zákonné přestávky, max. hodiny, dohody o provedení práce…) je argument pro placenou verzi.

---

## 5. Obrazovky

Navigace: na mobilu spodní lišta s 5 položkami + „Více“, na desktopu boční panel. Každá obrazovka má štítek `[0X] Název`, nejvýš jedno limetkové tlačítko a dole pruh „Chcete to sdílené pro celý tým… → Audit zdarma“.

| # | Obrazovka | Jedna věta | Prvky |
|---|---|---|---|
| 00 | **Přehled** | Co dnes potřebuju vědět. | dnešní směny a kdo je v práci (z docházky); neobsazené směny tohoto týdne (oranžově); položky „chybí“ z nákupu; první spuštění → karta „Naplnit ukázkovými daty“ (limetkové tlačítko) |
| 01 | **Tým** | Kdo u nás pracuje. | seznam karet (jméno, role, sazba, barevný proužek); formulář přidat/upravit; smazat s potvrzením; počítadlo „4 / 6“; při 7. hláška „V ukázce je limit 6 lidí. Pro větší tým se ozvěte.“ + odkaz na audit |
| 02a | **Provoz** | Kdy máme otevřeno a jaké máme směny. | otevírací doba po dnech (čas od–do / zavřeno); typy směn (název, od, do, počet lidí); výjimky počtu na den |
| 02b | **Dostupnosti** | Kdo kdy může. | výběr osoby; mřížka dny × směny, klik cykluje může → raději ne → nemůže (barva + ikona + text, ne jen barva); přepínač „šablona / jen tento týden“ |
| 02c | **Rozpis směn** | Návrh a schválení týdne. | výběr týdne (‹ ›); **„Navrhnout rozpis“** (limetka); desktop: mřížka dny × směny, čárkovaný = návrh, plná limetka = schváleno, neobsazené červeně „CHYBÍ 1“; přetažení mezi buňkami (desktop) a výběr osoby v buňce (mobil i klávesnice); „Schválit vše“ / schválit jednotlivě; souhrn hodin na osobu; tisk A4 na šířku; CSV; .ics pro každého zvlášť; mobil: seznam po dnech |
| 03 | **Docházka** | Kdo kdy přišel a odešel. | velká tlačítka „Teď přišel / odešel“ u každého; ruční zápis (datum, od, do, přestávka); měsíční přehled po osobách: odpracováno × naplánováno (schválené směny), rozdíl oranžově, orientační částka; poznámka „Orientační výpočet, nenahrazuje mzdové účetnictví.“; CSV |
| 04 | **Kalkulačka ceny** | Kolik mě stojí nápoj a kolik na něm vydělám. | suroviny (název, jednotka, balení, cena); receptura nápoje (suroviny × množství) → náklad/ks; zadání marže **nebo** ceny → dopočet druhého; přepínač s DPH / bez DPH + pole sazby (bez výchozí hodnoty); tabulka všech nápojů řaditelná podle marže |
| 05 | **Alergeny** | Štítky pro vitrínu a menu. | seznam produktů; zaškrtávání 14 alergenů (číslo + název); náhled kartičky; tisk kartiček (8 na A4); řádek do menu („Mrkvový dort — 1, 3, 7, 8“) s kopírováním; poznámka „Za správnost alergenů odpovídá provozovatel.“ |
| 06 | **Nákupní seznam** | Co dokoupit. | rychlé přidání z „často kupovaných“ (čipy); položka: název, množství, kategorie, dodavatel, stav (chybí / objednáno / naskladněno); filtr a seskupení podle dodavatele; „Zkopírovat jako text“; tisk |
| 07 | **Data** | Záloha a úklid. | export JSON; import JSON (s potvrzením); naplnit ukázkovými daty; smazat vše (potvrzení zadáním slova „SMAZAT“); informace, kolik místa data zabírají |

**14 alergenů:** příloha II nařízení (EU) č. 1169/2011. V kódu bude komentář s odkazem na EUR-Lex (https://eur-lex.europa.eu/eli/reg/2011/1169/oj). Znění ve fázi 1 ověřím přímo z EUR-Lex a krátké názvy pro kartičky sladím s tím, co používá SZPI.

---

## 6. Úmyslně mimo rozsah (= placená verze)

- **Sdílení v týmu.** Data jsou v jednom prohlížeči, takže dostupnosti zadává vedoucí za všechny. Každý ze svého telefonu je zadat nemůže. ⚠️ Viz otázka č. 1.
- Přihlášení, role a oprávnění (zaměstnanec vidí jen své).
- Napojení na pokladnu (tržby, prodané kusy → skutečná marže).
- Mzdy, zákonné limity (odpočinek mezi směnami, přestávky dle ZP, DPP/DPČ), export pro účetní.
- Víc než 6 lidí, víc provozoven.
- Notifikace (SMS, push, e-mail) o rozpisu a výměně směn.
- Výměna směn mezi zaměstnanci, schvalovací workflow.
- Skladové hospodářství, automatické objednávky u dodavatelů.
- Alergeny automaticky z receptur a vícejazyčné menu.
- Optimální (ne hladový) rozvrhovač a historie a statistiky.

---

## 7. Fáze 2: kontaktní formulář (jen návrh, nic nestavím)

- Worker `POST /api/kontakt`. Pole: jméno, e-mail, název provozu, zpráva. Dvě oddělená zaškrtávátka: souhlas s odpovědí (povinné) a novinky (nepovinné, nezaškrtnuté). Dále skryté honeypot pole a minimální doba vyplnění.
- Limit: 3 odeslání za hodinu na IP. IP neukládám v čitelné podobě, jen jako hash se solí a TTL v KV.
- Možnosti doručení (bez zásahu do e-mailového DNS a Email Routingu):
  - **A) Uložit do D1 + jednoduchá chráněná stránka se seznamem** (Cloudflare Access na tvůj e-mail). Žádný klíč třetí strany. **Doporučuju.**
  - **B) Transakční e-mail přes službu typu Resend/Postmark.** Potřebuje API klíč jako secret a ověřenou doménu odesílatele, a to je zásah do DNS → potřeboval bych tvé GO.
  - **C) Webhook do Telegramu/Discordu.** Rychlé notifikace, ale data jdou třetí straně.
- Z localStorage se do formuláře nic automaticky neposílá.

---

## 8. Nasazení (návrh)

- Repo `specai-kavarna-demo` (soukromé), práce ve větvi `test`. `main` jen po GO.
- Cloudflare Pages projekt `specai-kavarna-demo`. Náhled z větve `test` → `test.specai-kavarna-demo.pages.dev`.
- Produkce `gastro.specai.cz` až po GO. Pak jeden záznam: `CNAME gastro → specai-kavarna-demo.pages.dev` (proxied). Přesný záznam ti předtím ukážu.
- `_headers`: přísná CSP (`default-src 'self'`), `Referrer-Policy: no-referrer`, `Permissions-Policy` vše vypnuté.

---

## 9. Rizika a slabá místa (na rovinu)

1. **„Každý člověk zadá, kdy může“ bez backendu nefunguje tak, jak to asi myslíš.** Data jsou v jednom telefonu. Řešení v ukázce: vedoucí to zadá za ostatní, nebo si zaměstnanec v telefonu vyplní dostupnost a pošle ji jako krátký kód nebo soubor, který vedoucí naimportuje. Druhá varianta je chytrá, ale přidává složitost. Pro prodej je to ale vlastně dobrý háček: „chcete, aby to vyplňovali sami? → placená verze“.
2. **localStorage je křehký.** Safari na iOS může data webu smazat po 7 dnech bez návštěvy, pokud web není přidaný na plochu. Do aplikace dám viditelné doporučení zálohovat a „přidat na plochu“.
3. **Přetahování na mobilu** je nespolehlivé a nepřístupné. Na mobilu a z klávesnice proto bude změna osoby přes výběr. Přetahování jen na desktopu jako bonus.
4. **Fonty:** Hubot Sans a Mona Sans stáhnu z oficiálních repozitářů GitHubu (`github/hubot-sans`, `github/mona-sans`), JetBrains Mono z `JetBrains/JetBrainsMono`. Pokud je síťová politika mého prostředí nepustí, budu potřebovat soubory od tebe.
5. **„Nesmí to vypadat jako hotový software“ × design Hledáček.** Precizní tmavý design bude působit dost profesionálně. Odlišení zajistí výrazný pruh „Ukázka“, limity a texty „orientační“. Jestli chceš víc (třeba vodoznak „UKÁZKA“ v tisku), řekni.

---

## 10. Otázky na tebe

1. **Repozitář.** Moje GitHub oprávnění v této session je jen na `kajaspecian/primadelika`, nový repo vytvořit nesmím. Založíš prosím prázdný soukromý repo `kajaspecian/specai-kavarna-demo`? Já ho pak připojím a pracuju ve větvi `test`. (Do primadeliky nic necommituju, tenhle návrh leží jen v mém pracovním adresáři.)
2. **Cloudflare Pages.**
   - **(a) Git integrace:** propojíš Cloudflare Pages s repem v dashboardu. Náhledy pak vznikají samy z větve `test`. Čistší řešení.
   - **(b) Přímé nahrání:** nasazuju z prostředí přes API / `wrangler pages deploy --branch test`.

   Kterou variantu chceš? U (b) potřebuju potvrdit, že mám použít účet, kde je zóna `specai.cz`.
3. **Dostupnosti:** stačí v ukázce „vedoucí zadává za všechny“, nebo chceš i variantu „zaměstnanec pošle kód/soubor“?
4. **Pravidla rozpisu:** platí max. 1 směna na osobu a den? Chceš volitelný limit hodin za týden na osobu (např. pro brigádníky)?
5. **Limity v ostatních modulech:** jen 6 lidí, nebo i třeba max. 10 nápojů / 20 produktů jako další háček? Já bych doporučil jen 6 lidí. Víc limitů působí otravně a lidi odradí dřív, než pochopí hodnotu.
6. **Analytika:** chceš Cloudflare Web Analytics? Je bez cookies, ale znamená jeden skript od Cloudflare (`static.cloudflareinsights.com`) a musel bych ho povolit v CSP. Bez tvého ano ho nedám.
7. **Kontaktní formulář (fáze 2):** varianta A / B / C?
8. **Logo SpecAI:** máš SVG logo, nebo stačí textové „SpecAI“ v JetBrains Mono?
9. **Odkaz na audit:** `https://specai.cz/#audit` mám mít i s UTM parametrem (např. `?utm_source=gastro-demo`)? Pomohlo by ti to poznat, odkud klient přišel, a nejsou to cookies.
10. **Měna a lokalizace:** jen CZK, čeština, týden od pondělí, časové pásmo Europe/Prague. OK?

---

## 11. Rozhodnutí po 1. kole (27. 11. 2026)

| # | Rozhodnutí |
|---|---|
| Repo | `kajaspecian/gastro` (prázdné). Práce ve větvi `test`, `main` jen po GO. |
| Doména | `gastro.specai.cz`. Zóna `specai.cz` je na Cloudflare aktivní, záznam `gastro` zatím neexistuje. |
| Nasazení | Git integrace Cloudflare Pages ↔ GitHub (propojuje Kája v dashboardu). |
| Dostupnosti | Zadává jen vedoucí. |
| Rozpis | Volitelný limit směn na osobu za den + volitelný limit hodin za týden. *(čeká na potvrzení výkladu)* |
| Limity | Jediný limit: 6 lidí, přidávání tlačítkem „+ Přidat člověka“. Ostatní moduly bez limitu. |
| Lokalizace | Jen CZ, čeština, CZK, týden od pondělí, Europe/Prague. |
| Branding exportů | Logo SpecAI + „Vytvořeno v ukázce gastro.specai.cz · specai.cz“ v tisku/PDF; v .ics v popisu události; v JSON pole `generator`. CSV *(čeká na rozhodnutí)*. |
| Spodní CTA | Ve stylu faktury.specai.cz („Potřebujete víc…?“ + odrážky + „Kontaktovat SpecAI →“ na `#kontakt`). Obsah: krátký/dlouhý týden (nerovnoměrné rozvržení), fond pracovní doby, hlídání pravidel zákoníku práce (odpočinky 11 h / 35 h, směna max 12 h, přestávka po 6 h, rozvrh pro dohodáře 3 dny předem, limity DPP/DPČ). Paragrafy ověřím v e-Sbírce. |

### Kolo 2 (GO)

- Grafický manuál SpecAI „Hledáček“: písma SpecAI Display / SpecAI Text / JetBrains Mono a logo převzaty 1:1.
- Bod 4: volitelně max. směn za den a max. hodin týdně na osobu + volitelný počet lidí pro konkrétní den.
- Bod 5: jediný limit je 6 lidí, přidávání tlačítkem „Přidat člověka“.
- CSV podle původního zadání (čistá tabulka, značka jen v názvu souboru `specai-…csv`). Značka SpecAI je v tisku/PDF (logo + patička), v .ics (popis události) a v JSON (`generator`).
- Kontaktní formulář (fáze 2) odpadá, odkazuje se na formulář na specai.cz (`#kontakt`). Analytika není.

---

## 12. TODO — co nechávám na placenou verzi

- [ ] Sdílení v týmu: každý zaměstnanec zadává dostupnost ze svého telefonu, přihlášení a role.
- [ ] Automatická synchronizace směn do osobního kalendáře každého zaměstnance (v ukázce jen ruční stažení .ics).
- [ ] Hlídání zákoníku práce v rozpisu: odpočinek 11 h mezi směnami a 35 h v týdnu, max. 12 h směna, přestávka po 6 h.
- [ ] Krátký a dlouhý týden (nerovnoměrné rozvržení) a fond pracovní doby za vyrovnávací období.
- [ ] DPP/DPČ: limity hodin, rozvrh nejpozději 3 dny předem.
- [ ] Značka SpecAI i v CSV exportech (hlavičkový řádek) bez rozbití importu do mzdového softwaru — např. jako samostatný list v XLSX.
- [ ] Napojení na pokladnu (tržby, prodané kusy → skutečná marže) a podklady pro mzdy.
- [ ] Víc než 6 lidí, víc provozoven.
- [ ] Výměna směn mezi zaměstnanci a notifikace.
- [ ] Sklad a automatické objednávky u dodavatelů.
- [ ] Alergeny automaticky z receptur, vícejazyčné menu.
- [ ] Optimální rozvrhovač (místo hladového algoritmu) a historie/statistiky.
