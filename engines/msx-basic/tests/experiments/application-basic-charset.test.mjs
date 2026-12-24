import test from 'node:test';
import assert from 'node:assert/strict';
import { createCharset } from '../../src/experiments/application-basic/charset.mjs';
import { encodeMsxText } from '../../src/experiments/application-basic/msx-encoding.mjs';

test('open 8x8 character generator includes Latin and KOI8-R glyphs', () => {
  const font = createCharset();
  assert.equal(font.bytes().length, 2048);
  for (const code of encodeMsxText('AЯяЁёЪъ')) {
    const rows = Array.from({length: 8}, (_, row) => font.read(code, row));
    assert.ok(rows.some(Boolean));
    assert.ok(rows.every(value => !(value & 7)), 'glyph fits five visible columns');
  }
});

test('Latin and Russian glyphs keep readable undistorted five-column shapes', () => {
  const font = createCharset();
  const rows = char => Array.from({length: 8}, (_, row) => font.read(encodeMsxText(char)[0], row));
  assert.deepEqual(rows('A'), [0x60, 0x90, 0x90, 0xf0, 0x90, 0x90, 0, 0]);
  assert.deepEqual(rows('Я'), [0x70, 0x90, 0x90, 0x70, 0x50, 0x90, 0, 0]);
  assert.notDeepEqual(rows('я'), rows('п'));
  assert.notDeepEqual(rows('Ё'), rows('Е'));
  assert.notDeepEqual(rows('ё'), rows('е'));
  assert.equal(rows('Ё')[0], 0x50, 'Ё has two separate dots');
  assert.equal(rows('ё')[0], 0xa0, 'ё has two separate dots');
});

test('character edits and table replacement are isolated and announce changes', () => {
  let changes = 0;
  const font = createCharset({onChange() { changes++; }}), original = font.bytes();
  font.write(65, 2, 0x80);
  assert.equal(font.read(65, 2), 0x80);
  const replacement = font.bytes();
  replacement[65 * 8 + 2] = 0x40;
  assert.equal(font.read(65, 2), 0x80);
  font.setTable(replacement);
  assert.equal(font.read(65, 2), 0x40);
  font.reset();
  assert.deepEqual(font.bytes(), original);
  assert.equal(changes, 3);
  assert.throws(() => font.setTable(new Uint8Array(10)), RangeError);
});
