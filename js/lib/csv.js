// CSV for Czech Excel: semicolon separator, CRLF, UTF-8 BOM.

const needsQuote = /[";\r\n]/;

export function cell(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  // guard against formula injection when opened in a spreadsheet
  const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s) ? `'${s}` : s;
  return needsQuote.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCSV(headers, rows) {
  const lines = [headers.map(cell).join(';'), ...rows.map((r) => r.map(cell).join(';'))];
  return '﻿' + lines.join('\r\n') + '\r\n';
}

/** Czech number format for CSV: 12.5 -> "12,5" */
export function num(n, digits = 2) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '';
  return Number(n).toFixed(digits).replace('.', ',');
}
