import test from 'node:test';
import assert from 'node:assert/strict';
import { addressesInColumn, auditContracts } from '../../scripts/rom-contract-audit.mjs';

test('range parser clips to BASIC ROM and supports repeated dollar signs and overlaps', () => {
  assert.deepEqual([...addressesInColumn('`$3FFE–$4001, $4001, $7FFE–$8001`')].sort((a,b)=>a-b), [0x4000,0x4001,0x7ffe,0x7fff]);
  assert.throws(() => addressesInColumn('`$5002–$5001`'), RangeError);
});
test('known missing areas are compacted once despite overlapping code rows', () => {
  const registry = '| Диапазон | Реализация |\n| `5000–500A` | [a](../src/rom/a.mjs) |\n| `5008–500C` | [b](../src/core/b.mjs) |\n| `500D–500F` | Данные |\n## Исследование диапазонов\n| `6000–6001` | [z](../src/rom/z.mjs) |';
  const inventory = '| Адрес | Роль |\n| `$5000–$5004` | A |\n| `$5008` | B |';
  assert.deepEqual(auditContracts(registry, inventory), {codeBytes:13,inventoryBytes:6,unlinkedBytes:7,unlinkedRanges:[{start:0x5005,end:0x5007,size:3},{start:0x5009,end:0x500c,size:4}]});
});
