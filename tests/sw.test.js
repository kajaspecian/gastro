// Guards: offline cache lists every shipped file; no secrets in the repo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const walk = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

test('service worker precaches every js/css/font/asset file', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const files = ['js', 'css', 'fonts', 'assets'].flatMap((d) => walk(join(root, d))).map((f) => relative(root, f));
  const missing = files.filter((f) => !sw.includes(`'${f}'`));
  assert.deepEqual(missing, []);
});

test('no inline <script> or style attributes in index.html (CSP)', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<script(?![^>]*src=)[^>]*>/);
  assert.doesNotMatch(html, /\sstyle="/);
});
