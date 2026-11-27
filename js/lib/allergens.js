// The 14 allergens that must be declared in the EU.
// Source: Regulation (EU) No 1169/2011, Annex II
//   https://eur-lex.europa.eu/eli/reg/2011/1169/oj
//   (consolidated CS text: https://eur-lex.europa.eu/legal-content/CS/TXT/?uri=CELEX:02011R1169-20180101)
// Numbering 1–14 follows the order of Annex II, as used in Czech menus (SZPI guidance).
// The `short` names are for labels; `full` keeps the Annex II scope in brief.
// NOTE: the official text could not be fetched from the build environment (network
// policy). Verify the wording against EUR-Lex before production use.

export const ALLERGENS = Object.freeze([
  { n: 1, short: 'Lepek', full: 'Obiloviny obsahující lepek (pšenice, žito, ječmen, oves, špalda, kamut nebo jejich hybridní odrůdy)' },
  { n: 2, short: 'Korýši', full: 'Korýši a výrobky z nich' },
  { n: 3, short: 'Vejce', full: 'Vejce a výrobky z nich' },
  { n: 4, short: 'Ryby', full: 'Ryby a výrobky z nich' },
  { n: 5, short: 'Arašídy', full: 'Jádra podzemnice olejné (arašídy) a výrobky z nich' },
  { n: 6, short: 'Sója', full: 'Sójové boby a výrobky z nich' },
  { n: 7, short: 'Mléko', full: 'Mléko a výrobky z něj (včetně laktózy)' },
  { n: 8, short: 'Ořechy', full: 'Skořápkové plody (mandle, lískové, vlašské, kešu, pekanové, para ořechy, pistácie, makadamie)' },
  { n: 9, short: 'Celer', full: 'Celer a výrobky z něj' },
  { n: 10, short: 'Hořčice', full: 'Hořčice a výrobky z ní' },
  { n: 11, short: 'Sezam', full: 'Sezamová semena a výrobky z nich' },
  { n: 12, short: 'Siřičitany', full: 'Oxid siřičitý a siřičitany v koncentracích vyšších než 10 mg/kg nebo 10 mg/l' },
  { n: 13, short: 'Vlčí bob', full: 'Vlčí bob (lupina) a výrobky z něj' },
  { n: 14, short: 'Měkkýši', full: 'Měkkýši a výrobky z nich' },
]);

export function allergenLine(name, numbers) {
  const ns = [...new Set(numbers || [])].filter((n) => n >= 1 && n <= 14).sort((a, b) => a - b);
  return ns.length ? `${name} — alergeny: ${ns.join(', ')}` : `${name} — bez alergenů ze seznamu EU`;
}
