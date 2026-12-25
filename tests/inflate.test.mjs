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
