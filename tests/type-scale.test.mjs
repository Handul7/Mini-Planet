// Every text and every space between things is taken from one scale, written down at the top of src/style.css.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const TEXT = [0, 11, 12, 13, 15, 17, 20, 24, 32];
const SPACE = [0, 1, 2, 4, 6, 8, 12, 16, 20, 24, 32, 48, 64];
const LINE = [1, 1.25, 1.45, 1.65];
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const sheets = { 'src/style.css': read('src/style.css'), 'src/home.css': read('src/home.css'), '404.html': read('404.html').match(/<style>([\s\S]*?)<\/style>/)[1] };
const declarations = (css) => [...css.matchAll(/(?<=[;{\s])([a-z-]+)\s*:\s*([^;{}]+)/g)].map(([, name, value]) => [name, value.trim()]);
const plain = (value) => { let before; do { before = value; value = value.replace(/[a-z-]*\([^()]*\)/g, ''); } while (value !== before); return value; };   // sizes that follow the screen are free

for (const [file, css] of Object.entries(sheets)) {
  test(`${file} keeps to the scale`, () => {
    const off = [];
    for (const [name, value] of declarations(css)) {
      const sizes = [...plain(value).matchAll(/(-?[\d.]+)px/g)].map((match) => Math.abs(Number(match[1])));
      if (name === 'font-size' || name === 'font') {
        if (sizes.length && !TEXT.includes(sizes[0])) off.push(`${name}: ${value}`);
        const line = name === 'font' && value.match(/^[^(]*?px\/([\d.]+)/);
        if (line && !LINE.includes(Number(line[1]))) off.push(`${name}: ${value}`);
      } else if (name === 'line-height') {
        if (/^[\d.]+$/.test(value) && !LINE.includes(Number(value))) off.push(`${name}: ${value}`);
      } else if (name === 'letter-spacing') {
        if (!/^var\(--track-(display|title|text|label)\)$/.test(value)) off.push(`${name}: ${value}`);
      } else if (/^((row-|column-)?gap|(padding|margin)(-(top|right|bottom|left))?)$/.test(name)) {
        if (sizes.some((size) => !SPACE.includes(size))) off.push(`${name}: ${value}`);
      }
    }
    assert.deepEqual(off, []);
  });
}
