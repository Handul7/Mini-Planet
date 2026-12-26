import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { constants, gunzipSync, gzipSync } from 'node:zlib';
import { gunzip } from '../src/world/inflate.js';

const same = (packed) => assert.ok(Buffer.from(gunzip(new Uint8Array(packed))).equals(gunzipSync(packed)));

test('the packed models open without DecompressionStream', async () => {
  same(await readFile(new URL('../assets/paper/models.bin', import.meta.url)));
});

test('stored, fixed and dynamic blocks all unpack', () => {
  const text = Buffer.from('어린왕자의 장미는 북극에 있어요. '.repeat(400)), noise = Buffer.from(Array.from({ length: 70000 }, (_, i) => (i * i * 31 + (i >> 3)) & 255));
  for (const data of [text, noise, Buffer.from('a'), Buffer.alloc(0)]) {
    same(gzipSync(data, { level: 0 }));
    same(gzipSync(data, { strategy: constants.Z_FIXED }));
    same(gzipSync(data, { level: 9 }));
  }
});

test('a broken download is reported instead of drawn', () => {
  const packed = new Uint8Array(gzipSync(Buffer.from('rose '.repeat(200))));
  assert.throws(() => gunzip(packed.subarray(0, packed.length - 12)));
  assert.throws(() => gunzip(new TextEncoder().encode('<!doctype html><title>not found</title>')), /gzip/);
});

test('every model unfolds into exactly the corners it was packed with, from a small file', async () => {
  const packed = await readFile(new URL('../assets/paper/models.bin', import.meta.url));
  assert.ok(packed.length < 900 * 1024, `models.bin is ${Math.round(packed.length / 1024)} KB`);
  const { loadPaperModels, paperGeometry } = await import('../src/world/paper-models.js?v=164');
  const models = await loadPaperModels(packed);
  let parts = 0;
  for (const [name, list] of models) for (const part of list) {
    if (!part.points) { assert.ok(list.some(({ parent }) => parent === part.name) && !part.faces, `${name}/${part.name} carries others`); continue; }
    const geometry = paperGeometry(name, part.name, part.slot), { position, color, role } = geometry.attributes;   // throws if the two sides disagree
    assert.equal(position.count, part.folded, `${name}/${part.name}`);
    assert.equal(geometry.index.count, (part.made + part.hull) * 3);
    assert.equal(geometry.userData.solid, part.made * 3);
    assert.ok(color.count === position.count && role.count === position.count);
    for (const value of [position.array[0], color.array[0], color.array[color.array.length - 1]]) assert.ok(Number.isFinite(value));
    for (let i = 0, top = 0; i < geometry.index.count; i++) assert.ok((top = geometry.index.array[i]) < position.count);
    parts++;
  }
  assert.ok(parts > 100);
});
