// Count unique addresses in the registry's transferred-routine table only.
import { readFile } from 'node:fs/promises';
const text = await readFile(new URL('../docs/rom-addresses.md', import.meta.url), 'utf8');
const rows = text.split('## Исследование диапазонов')[0].split('\n');
const covered = new Set();
for (const row of rows) {
  if (!row.startsWith('| `') || !/\.\.\/src\/(?:rom|core)\//.test(row)) continue;
  const column = row.split('|')[1];
  for (const match of column.matchAll(/([\dA-F]{4})\s*[–-]\s*([\dA-F]{4})/gi)) {
    const first = Math.max(0x4000, parseInt(match[1], 16));
    const last = Math.min(0x7fff, parseInt(match[2], 16));
    for (let address = first; address <= last; address++) covered.add(address);
  }
  const singles = column.replace(/[\dA-F]{4}\s*[–-]\s*[\dA-F]{4}/gi, '');
  for (const match of singles.matchAll(/(?<![\dA-F])([\dA-F]{4})(?![\dA-F])/gi)) {
    const address = parseInt(match[1], 16);
    if (address >= 0x4000 && address <= 0x7fff) covered.add(address);
  }
}
console.log(`${covered.size} / 16384 = ${(covered.size / 16384 * 100).toFixed(2)}%`);
console.log('Unique addresses in registered transferred ranges; this is not interpreter completeness.');
