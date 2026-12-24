import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseAddressList, indexEntries, coverage, updateActivity, RECENT_MS, REGIONS } from '../../src/browser/memory-map-data.mjs';

const url = 'http://localhost:8000/docs/rom-addresses.md';
test('parses only translated table, including overlaps and disjoint inclusive ranges', () => {
  const markdown = '| `4000–4002, 4005` | [a.mjs](../src/rom/a.mjs) | tested |\n| `4002–4003` | [b.mjs](../src/rom/b.mjs) | ok |\n## Исследование диапазонов\n| `5000–5FFF` | [not.mjs](../src/rom/not.mjs) | partial |';
  const entries = parseAddressList(markdown, url), index = indexEntries(entries);
  assert.equal(entries.length, 2); assert.equal(index[0x4000].length, 1); assert.equal(index[0x4002].length, 2);
  assert.equal(index[0x4004].length, 0); assert.equal(index[0x4005].length, 1); assert.equal(index[0x5000].length, 0);
  assert.equal(entries[0].url, 'http://localhost:8000/src/rom/a.mjs');
});
test('real file contains known transferred range and the regions cover 36 KiB', async () => {
  const text = await readFile(new URL('../../docs/rom-addresses.md', import.meta.url), 'utf8');
  const index = indexEntries(parseAddressList(text, url));
  assert.ok(index[0x4ea9].some(entry => entry.name === 'uppercase.mjs'));
  assert.equal(REGIONS.reduce((sum, r) => sum + r.end-r.start+1, 0), 36*1024);
});
test('invalid ranges and links fail visibly', () => {
  assert.throws(() => parseAddressList('| `4002–4001` | [x.mjs](../src/x.mjs) | ok |', url));
  assert.throws(() => parseAddressList('| `4000–4001` | [x.mjs](https://bad.example/x.mjs) | ok |', url));
  assert.throws(() => parseAddressList('no table', url));
});

test('coverage counts unique bytes, includes endpoints and clips to the region', () => {
  const entries = parseAddressList('| `3FFF–4001` | [a.mjs](../src/rom/a.mjs) | ok |\n| `4001–4002, 7FFF–8000` | [b.mjs](../src/rom/b.mjs) | ok |', url);
  const result = coverage(indexEntries(entries), REGIONS[1]);
  assert.equal(result.covered, 4); assert.equal(result.total, 16384); assert.equal(result.percent, 4 / 16384 * 100);
});

test('data and code both count toward coverage without double-counting overlaps', () => {
  const text = '| `4000–4002` | [a.mjs](../src/rom/a.mjs) | code |\n| `4002`, `4004–4005` | Данные — [реестр](rom-data.md) | table |';
  const entries = parseAddressList(text, url), index = indexEntries(entries);
  assert.equal(entries.length, 2);
  assert.equal(index[0x4002].length, 2);
  assert.equal(index[0x4004][0].type, 'data');
  assert.equal(index[0x4005][0].url, 'http://localhost:8000/docs/rom-data.md');
  assert.equal(coverage(index, REGIONS[1]).covered, 5);
  assert.throws(() => parseAddressList(text.replace('rom-data.md', 'https://bad.example/rom-data.md'), url));
});

test('marks changed addresses only and expires them after five minutes', () => {
  const index = text => indexEntries(parseAddressList(text, url));
  const row = range => `| \`${range}\` | [a.mjs](../src/rom/a.mjs) | tested |`;
  const first = updateActivity(null, index(row('4000')), {}, 1000);
  assert.deepEqual(first.recent, {});
  const next = updateActivity(first.signatures, index(row('4000–4001')), first.recent, 2000);
  assert.equal(next.recent[0x4000], 2000); // its associated range changed
  assert.equal(next.recent[0x4001], 2000);
  const before = updateActivity(next.signatures, index(row('4000–4001')), next.recent, 2000 + RECENT_MS - 1);
  assert.equal(before.recent[0x4001], 2000);
  const expired = updateActivity(before.signatures, index(row('4000–4001')), before.recent, 2000 + RECENT_MS);
  assert.deepEqual(expired.recent, {});
  const removed = updateActivity(next.signatures, index(row('4000')), next.recent, 3000);
  assert.equal(removed.recent[0x4001], undefined);
});


test('учитывает строки с несколькими файлами и проверяет каждую ссылку', () => {
  const row = '| `629A–62B9` | [a.mjs](../src/rom/a.mjs), [b.mjs](../src/rom/b.mjs) | общий диапазон |';
  const entries = parseAddressList(row, url);
  assert.equal(entries.length, 2);
  assert.deepEqual(entries.map(entry => entry.name), ['a.mjs', 'b.mjs']);
  assert.equal(coverage(indexEntries(entries), { start: 0x629a, end: 0x62b9 }).covered, 32);
  assert.throws(() => parseAddressList(row.replace('../src/rom/b.mjs', 'https://bad.example/b.mjs'), url));
});
