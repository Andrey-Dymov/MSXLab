import test from 'node:test';
import assert from 'node:assert/strict';
import { addresses, parseRows, parseLabels, buildCrosswalk, renderCrosswalk } from '../scripts/candidate-label-crosswalk.mjs';

test('range and singleton addresses are matched without bridging gaps', () => {
  assert.deepEqual([...addresses('`$4001–$4003`, `$4008`, `4010–4011`')], [0x4001,0x4002,0x4003,0x4010,0x4011,0x4008]);
  assert.throws(() => addresses('`4003–4001`'), /Reversed range/);
});

test('crosswalk preserves uncertainty and ties explicit test links to their row', () => {
  const labels = parseLabels([{ path: 'index.md', text: '| [C4001](https://example.test/a) |\n| [J4008](https://example.test/b) |' }]);
  const registry = parseRows('| `4001–4003` | [x](../src/rom/example.mjs) | [probe](../tests/oracle/example-check.mjs) |');
  const inventory = parseRows('| `$4001` | Example | Contract | Calls | Evidence |');
  const summary = parseRows('| `$4002` | Unrelated | [other](../../tests/oracle/other-check.mjs) |');
  const data = parseRows('| `4008` | Inline byte |');
  const rows = buildCrosswalk({ labels, registry, inventory, summary, data, jsPaths: ['src/rom/example.mjs'], testNames: new Set(['example-check.mjs','other-check.mjs']) });
  assert.deepEqual(rows[0].js, ['src/rom/example.mjs']);
  assert.deepEqual(rows[0].inventoryRows, [1]);
  assert.deepEqual(rows[0].tests, [{ name: 'example-check.mjs', sources: ['docs/rom-addresses.md:1'] }]);
  assert.deepEqual(rows[0].namedTests, []);
  const named = buildCrosswalk({ labels, registry: parseRows('| `4001` | [x](../src/rom/example.mjs) | evidence |'), inventory: [], summary: [], data: [], jsPaths: ['src/rom/example.mjs'], testNames: new Set(['example-check.mjs']) });
  assert.deepEqual(named[0].namedTests, ['example-check.mjs']);
  assert.match(renderCrosswalk(named), /по имени JS/);
  const leads = parseRows('| `$4001` | [candidate](../../tests/oracle/import-check.mjs) |');
  const withLeads = buildCrosswalk({ labels, registry, inventory, summary, data, leads, jsPaths: ['src/rom/example.mjs'], testNames: new Set(['example-check.mjs', 'import-check.mjs']) });
  assert.deepEqual(withLeads[0].tests.find(test => test.name === 'import-check.mjs').sources, ['docs/research/oracle-import-leads.md:1']);
  assert.deepEqual(rows[1].js, []);
  assert.deepEqual(rows[1].inventoryRows, []);
  assert.deepEqual(rows[1].tests, []);
  assert.deepEqual(rows[1].dataRows, [1]);
  const output = renderCrosswalk(rows);
  assert.match(output, /совпадение|пересечение/);
  assert.match(output, /Не установлено/);
  assert.doesNotMatch(output, /other-check\.mjs/);
});

test('ambiguous implementation basenames are not silently conflated', () => {
  assert.throws(() => buildCrosswalk({ labels: [], registry: [], inventory: [], summary: [], data: [], jsPaths: ['src/rom/same.mjs','src/core/same.mjs'], testNames: new Set() }), /Ambiguous JavaScript basename/);
});
