import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('плановые блоки непересекающиеся и покрывают весь ROM BASIC', async () => {
  let total = 0;
  for (const [prefix, count] of [['4000', 16], ['5000', 22], ['6000', 16], ['7000', 16]]) {
    const text = await readFile(new URL(`../../docs/research/completion-${prefix}.md`, import.meta.url), 'utf8');
    const spans = [...text.matchAll(/^\| `([\dA-F]{4})–([\dA-F]{4})` \|/gm)].map(m => [parseInt(m[1],16),parseInt(m[2],16)]);
    assert.equal(spans.length, count, prefix);
    let next = parseInt(prefix,16);
    for (const [start,end] of spans) { assert.equal(start,next,`gap or overlap at ${prefix}`); assert.ok(end >= start); next=end+1; }
    assert.equal(next,parseInt(prefix,16)+0x1000); total+=spans.length;
  }
  assert.equal(total,70);
});
