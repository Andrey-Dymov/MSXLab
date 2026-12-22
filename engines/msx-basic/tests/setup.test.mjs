import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('engine snapshot includes the approved roadmap and source directory', async () => {
  const plan = await readFile(new URL('../docs/PLAN.md', import.meta.url), 'utf8');
  const sourceGuide = await readFile(new URL('../src/README.md', import.meta.url), 'utf8');
  assert.match(plan, /3424/);
  assert.match(sourceGuide, /A04/);
});
