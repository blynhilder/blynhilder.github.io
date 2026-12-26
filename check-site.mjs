// Run with Node 20+ from any directory. No network or npm install required.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const icons = new Set([...read('assets/phosphor/style.css').matchAll(/\.(ph-[\w-]+):/g)].map(m => m[1]));
const pages = readdirSync(root, {recursive:true}).filter(f => f.endsWith('.html'));
let count = 0;
for (const file of [...pages, 'museum.js', 'assets/notes.js']) {
  const source = read(file);
  for (const [name] of source.matchAll(/\bph-[a-z0-9-]+/g)) {
    assert(icons.has(name), file + ' uses an unknown Phosphor icon ' + name);
  }
  if (!file.endsWith('.html')) continue;
  for (const [,link] of source.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(link) || link.includes('$' + '{')) continue;
    const target = resolve(root, dirname(file), decodeURIComponent(link.split(/[?#]/)[0]));
    assert(existsSync(target), file + ' has a broken reference to ' + link);
    count++;
  }
}
assert(existsSync(join(root, 'assets/phosphor/Phosphor.woff2')));
assert.equal(pages.filter(f => f.startsWith('topics')).length, 5);
assert.equal(pages.filter(f => f.startsWith('notes')).length, 5);
console.log(pages.length + ' pages, ' + count + ' local references and icon names OK');
