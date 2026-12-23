// Address-level cross-check only. An inventory entry that names one entry
// point may still describe a larger routine; absence here is an audit lead,
// not proof that a contract was never investigated.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const FIRST = 0x4000, LAST = 0x7fff;
const inRange = value => value >= FIRST && value <= LAST;

export function addressesInColumn(column) {
  const result = new Set();
  const ranges = /\$?([\da-f]{4})\s*[–-]\s*\$?([\da-f]{4})/gi;
  for (const match of column.matchAll(ranges)) {
    const start = parseInt(match[1], 16), end = parseInt(match[2], 16);
    if (start > end) throw new RangeError(`Reversed range: ${match[0]}`);
    for (let address = Math.max(start, FIRST); address <= Math.min(end, LAST); address++) result.add(address);
  }
  const rest = column.replace(ranges, ' ');
  for (const match of rest.matchAll(/(?<![\da-f])\$?([\da-f]{4})(?![\da-f])/gi)) {
    const address = parseInt(match[1], 16);
    if (inRange(address)) result.add(address);
  }
  return result;
}

function tableRows(text) {
  return text.split('\n').filter(line => /^\|\s*`/.test(line)).map(line => line.split('|').slice(1, -1).map(column => column.trim()));
}
function unionRows(rows) {
  const result = new Set();
  for (const row of rows) for (const address of addressesInColumn(row[0])) result.add(address);
  return result;
}
function compact(addresses) {
  const sorted = [...addresses].sort((a, b) => a - b), result = [];
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (j < sorted.length && sorted[j] === sorted[j - 1] + 1) j++;
    result.push({start: sorted[i], end: sorted[j - 1], size: j - i}); i = j;
  }
  return result;
}
export function auditContracts(registry, inventory) {
  const codeRows = tableRows(registry.split('## Исследование диапазонов')[0])
    .filter(row => /\.\.\/src\/(?:rom|core)\//.test(row[1] ?? ''));
  const code = unionRows(codeRows), inventoryAddresses = unionRows(tableRows(inventory));
  const unlinked = new Set([...code].filter(address => !inventoryAddresses.has(address)));
  return {codeBytes: code.size, inventoryBytes: inventoryAddresses.size, unlinkedBytes: unlinked.size, unlinkedRanges: compact(unlinked)};
}

async function main() {
  const [registry, inventory] = await Promise.all(['../docs/rom-addresses.md','../docs/rom-inventory.md'].map(path => readFile(new URL(path, import.meta.url), 'utf8')));
  const result = auditContracts(registry, inventory);
  if (process.argv.includes('--json')) { console.log(JSON.stringify(result, null, 2)); return; }
  const hex = n => n.toString(16).toUpperCase().padStart(4, '0');
  console.log(`Зарегистрированные адреса кода: ${result.codeBytes}; адреса в поле диапазона контрактов: ${result.inventoryBytes}; адреса кода без пересечения с полем контрактов: ${result.unlinkedBytes}.`);
  for (const range of result.unlinkedRanges) console.log(`${hex(range.start)}–${hex(range.end)} (${range.size})`);
  console.log('Это сравнение адресных полей, а не доказательство отсутствия контракта или реализации: записи могут указывать только точку входа.');
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
