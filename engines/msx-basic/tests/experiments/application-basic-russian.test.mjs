import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeMsxText, decodeMsxText } from '../../src/experiments/application-basic/msx-encoding.mjs';
import { runApplicationBasic, decodeBasicText } from '../../src/experiments/application-basic/runtime.mjs';
import { createScreenBuffer } from '../../src/experiments/application-basic/screen-buffer.mjs';

test('Russian MSX bytes and Cyrillic BASIC literals round-trip', () => {
  const phrase = 'Привет, мир!';
  const bytes = encodeMsxText(phrase);
  assert.equal(decodeMsxText(bytes), phrase);
  assert.equal(decodeBasicText(encodeMsxText('10 PRINT "Привет"')), '10 PRINT "Привет"');
  assert.equal(runApplicationBasic('10 PRINT "Привет"\n20 END'), 'Привет\n');
  const screen = createScreenBuffer();
  for (const byte of bytes) screen.write(byte);
  assert.equal(screen.text(), phrase);
});

test('INKEY$ receives the eight-bit MSX code', () => {
  const code = encodeMsxText('Я')[0];
  assert.equal(runApplicationBasic('10 PRINT INKEY$\n20 END', { readChar: () => code }), 'Я\n');
});

test('all Russian letters including Ё and Ъ survive source, input and output', () => {
  const phrase = 'Ёжик въехал в подъезд. Ъ ё';
  assert.equal(decodeMsxText(encodeMsxText(phrase)), phrase);
  assert.equal(runApplicationBasic(`10 PRINT "${phrase}"\n20 END`), `${phrase}\n`);
  assert.equal(runApplicationBasic('10 GET A$:PRINT A$\n20 END', {readChar:()=> 'Ё'}), 'Ё\n');
});
