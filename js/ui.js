// Tiny DOM helpers. No innerHTML with user data: everything goes through h().
import { AUDIT_URL, EXPORT_CREDIT } from './config.js';

/**
 * h('button', { class: 'btn', onclick: fn, aria: { label: 'Smazat' } }, 'text', child)
 * Styles go through el.style.setProperty (CSP: no inline style attributes).
 */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
      else if (k === 'style') for (const [p, val] of Object.entries(v)) el.style.setProperty(p, val);
      else if (k === 'aria') for (const [p, val] of Object.entries(v)) el.setAttribute(`aria-${p}`, String(val));
      else if (k === 'data') for (const [p, val] of Object.entries(v)) el.dataset[p] = val;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'value') el.value = v;
      else if (k === 'checked' || k === 'selected' || k === 'disabled' || k === 'required' || k === 'hidden') el[k] = Boolean(v);
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

const SVG = 'http://www.w3.org/2000/svg';
/** Simple line icons (decorative unless a label is given). */
export function icon(name, label) {
  const paths = {
    plus: 'M12 5v14M5 12h14',
    trash: 'M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3',
    check: 'M5 12l5 5 9-10',
    x: 'M6 6l12 12M18 6L6 18',
    edit: 'M4 20h4L19 9l-4-4L4 16v4z',
    print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
    download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
    upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
    copy: 'M8 8h12v12H8zM4 16V4h12',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    menu: 'M4 7h16M4 12h16M4 17h16',
    calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
    clock: 'M12 7v5l3 3M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
    magic: 'M5 19L19 5M15 4v3M19 9h-3M8 4v2M4 8h2',
  };
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '18');
  svg.setAttribute('height', '18');
  svg.setAttribute('class', 'icon');
  if (label) {
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
  } else svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', paths[name] || '');
  svg.append(p);
  return svg;
}

/** The SpecAI mark (finder corners + square). variant: approved | draft */
export function mark(variant = 'approved', size = 22) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 38 38');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('class', 'mark');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', 'M2 12V2h10M26 2h10v10M36 26v10H26M12 36H2V26');
  p.setAttribute('class', 'mark-corners');
  const r = document.createElementNS(SVG, 'rect');
  r.setAttribute('x', '13');
  r.setAttribute('y', '13');
  r.setAttribute('width', '12');
  r.setAttribute('height', '12');
  r.setAttribute('class', variant === 'draft' ? 'mark-draft' : 'mark-square');
  svg.append(p, r);
  return svg;
}

export function btn(label, onclick, opts = {}) {
  return h(
    'button',
    { type: opts.type || 'button', class: ['btn', opts.primary && 'btn-primary', opts.small && 'btn-sm', opts.danger && 'btn-danger', opts.ghost && 'btn-ghost', opts.class], onclick, aria: opts.aria, disabled: opts.disabled, title: opts.title },
    opts.icon ? icon(opts.icon) : null,
    label ? h('span', null, label) : null,
  );
}

export function iconBtn(name, label, onclick, opts = {}) {
  return h('button', { type: 'button', class: ['btn', 'btn-icon', opts.small && 'btn-sm', opts.danger && 'btn-danger', opts.class], onclick, aria: { label }, title: label }, icon(name));
}

/** "[02] Rozpis směn" */
export function sectionLabel(num, text) {
  return h('p', { class: 'label' }, `[${String(num).padStart(2, '0')}] ${text}`);
}

export function screenHead(num, label, title, lead) {
  return h('header', { class: 'screen-head' }, sectionLabel(num, label), h('h1', { class: 'h-section' }, title), lead ? h('p', { class: 'lead' }, lead) : null);
}

export function card(...children) {
  return h('section', { class: 'card' }, ...children);
}

export function field(label, input, hint) {
  const id = input.id || `f_${Math.random().toString(36).slice(2, 8)}`;
  input.id = id;
  return h('div', { class: 'field' }, h('label', { for: id }, label), input, hint ? h('p', { class: 'hint' }, hint) : null);
}

export function auditStrip() {
  return h(
    'aside',
    { class: 'audit-strip no-print', aria: { label: 'Nabídka SpecAI' } },
    h('span', null, 'Chcete to sdílené pro celý tým, napojené na pokladnu a mzdy?'),
    h('a', { href: AUDIT_URL, target: '_blank', rel: 'noopener' }, 'Audit zdarma →'),
  );
}

/** Lines shown only in print/PDF. */
export function printHeader(title, subtitle) {
  return h(
    'div',
    { class: 'print-only print-head' },
    h('div', { class: 'print-brand' }, mark('approved', 20), h('span', { class: 'wordmark' }, 'SPECAI')),
    h('div', null, h('strong', null, title), subtitle ? h('div', null, subtitle) : null),
  );
}

// ── Formatting ───────────────────────────────────────

const czk = new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n2 = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 2 });
export const fmtCZK = (v) => (v === null || v === undefined || !Number.isFinite(v) ? '—' : czk.format(v));
export const fmtNum = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? '—' : n2.format(v));
export const fmtPct = (v) => (v === null || v === undefined ? '—' : `${n2.format(v)} %`);

// ── Feedback ────────────────────────────────────────

export function toast(msg, kind = 'info') {
  let wrap = document.getElementById('toasts');
  if (!wrap) {
    wrap = h('div', { id: 'toasts', class: 'toasts', role: 'status', aria: { live: 'polite' } });
    document.body.append(wrap);
  }
  const t = h('div', { class: ['toast', `toast-${kind}`] }, msg);
  wrap.append(t);
  setTimeout(() => t.remove(), 4200);
}

/** Accessible confirm dialog. Resolves true/false. requireWord: user must type it. */
export function confirmDialog({ title, text, confirmLabel = 'Potvrdit', danger = false, requireWord = null }) {
  return new Promise((resolve) => {
    const input = requireWord ? h('input', { type: 'text', autocomplete: 'off', class: 'input', aria: { label: `Napište ${requireWord}` } }) : null;
    const ok = btn(confirmLabel, () => {
      if (requireWord && input.value.trim().toUpperCase() !== requireWord) {
        input.focus();
        input.setAttribute('aria-invalid', 'true');
        return;
      }
      close(true);
    }, { danger, class: 'btn-confirm' });
    const cancel = btn('Zrušit', () => close(false));
    const dlg = h(
      'dialog',
      { class: 'dialog', aria: { labelledby: 'dlg-title' } },
      h('h2', { id: 'dlg-title', class: 'h-card' }, title),
      text ? h('p', null, text) : null,
      requireWord ? field(`Pro potvrzení napište ${requireWord}`, input) : null,
      h('div', { class: 'row' }, cancel, ok),
    );
    function close(v) {
      dlg.close();
      dlg.remove();
      resolve(v);
    }
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(false);
    });
    document.body.append(dlg);
    dlg.showModal();
    (input || cancel).focus();
  });
}

// ── Files ───────────────────────────────────────────

export function download(filename, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Zkopírováno do schránky.', 'ok');
  } catch {
    const ta = h('textarea', { class: 'sr-only' });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    toast(ok ? 'Zkopírováno do schránky.' : 'Kopírování se nepovedlo. Označte text ručně.', ok ? 'ok' : 'error');
  }
}

/** Print with a page orientation. */
export function printPage(orientation = 'portrait') {
  // print.css maps this to a named @page (A4 portrait / landscape); no inline styles (CSP).
  document.documentElement.dataset.print = orientation;
  window.print();
}

export const credit = () => EXPORT_CREDIT;
