// Single place for links, limits and labels.

export const APP_VERSION = '0.4.0';

// Where "Audit zdarma" / "Kontaktovat SpecAI" lead. (specai.cz has no #audit anchor;
// its "Audit zdarma" button points to #kontakt.)
export const AUDIT_URL = 'https://specai.cz/#kontakt';
// Where the "Chci plnou verzi" button leads (buying = talking to me).
export const BUY_URL = 'https://specai.cz/#kontakt';
// After how long on the site the banner pointing to [10] Plná verze pops up.
export const PROMO_DELAY_MS = 3 * 60 * 1000;
export const SPECAI_URL = 'https://specai.cz/';
export const DEMO_HOST = 'gastro.specai.cz';

export const LIMITS = Object.freeze({
  people: 6,
});

export const DEMO_NOTE = 'Ukázka SpecAI – data máte jen ve svém prohlížeči';
export const EXPORT_CREDIT = `Vytvořeno v ukázce SpecAI · ${DEMO_HOST} · specai.cz`;

export const ROLES = Object.freeze([
  { id: 'barista', label: 'Barista' },
  { id: 'kuchar', label: 'Kuchař' },
  { id: 'vedouci', label: 'Vedoucí' },
]);

export const PERSON_COLORS = ['#7AA2FF', '#FF8FB1', '#5ED3F3', '#C9A7FF', '#FFB86B', '#8BE38B', '#F5E07A', '#FF8A80'];
