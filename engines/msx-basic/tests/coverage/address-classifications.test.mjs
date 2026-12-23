import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const columns = row => row.split('|').slice(1, -1).map(value => value.trim());
const sourceRows = text => text.split('\n').filter(row => row.startsWith('| `')).map(columns);
const registryRows = text => text.split('## Исследование диапазонов')[0].split('\n').filter(row => row.startsWith('| `')).map(columns);
const addresses = text => {
  const result = new Set(), ranges = /([\dA-F]{4})\s*[–-]\s*([\dA-F]{4})/gi;
  for (const match of text.matchAll(ranges)) for (let i = Math.max(0x4000, parseInt(match[1], 16)); i <= Math.min(0x7fff, parseInt(match[2], 16)); i++) result.add(i);
  for (const match of text.replace(ranges, '').matchAll(/(?<![\dA-F])([\dA-F]{4})(?![\dA-F])/gi)) {
    const value = parseInt(match[1], 16); if (value >= 0x4000 && value <= 0x7fff) result.add(value);
  }
  return result;
};
const union = (rows, first = new Set()) => { const result = new Set(first); for (const row of rows) for (const a of addresses(row[0])) result.add(a); return result; };
const script = name => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(`scripts/${name}.mjs`, root)), ...(name === 'rom-gaps' ? ['--unclassified'] : [])], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); return result.stdout;
};

test('общая таблица синхронизирована с реестрами данных и машинных границ', async () => {
  const [registry, data, machine] = await Promise.all([read('docs/rom-addresses.md'), read('docs/rom-data.md'), read('docs/rom-machine-code.md')]);
  const table = registry.split('| Диапазон ROM | Тип или реализация | Назначение и проверка |')[1].split('## Исследование диапазонов')[0];
  assert.doesNotMatch(table, /\n\s*\n\|/, 'Строки данных должны оставаться частью общей Markdown-таблицы');
  const all = registryRows(registry);
  for (const [source, link] of [[data, 'Данные — [реестр](rom-data.md)'], [machine, 'Машинная граница — [реестр](rom-machine-code.md)']]) {
    const expected = sourceRows(source).map(row => [row[0], row[1]]);
    const actual = all.filter(row => row[1] === link).map(row => [row[0], row[2]]);
    assert.deepEqual(actual, expected, `Строки ${link} должны полностью совпадать с источником`);
    assert.equal(new Set(actual.map(row => row[0])).size, actual.length, `Повтор диапазонов ${link}`);
  }
});

test('учёт кода, данных и машинных границ не дублирует адреса', async () => {
  const [registry, data, machine] = await Promise.all([read('docs/rom-addresses.md'), read('docs/rom-data.md'), read('docs/rom-machine-code.md')]);
  const all = registryRows(registry), code = all.filter(row => /\.\.\/src\/(?:rom|core)\//.test(row[1]));
  assert.ok(code.length > 0);
  const codeSet = union(code), withData = union(sourceRows(data), codeSet), withMachine = union(sourceRows(machine), withData);
  const progress = script('rom-progress');
  assert.match(progress, new RegExp(`^${codeSet.size} / 16384 = `));
  const gaps = script('rom-gaps');
  assert.match(gaps, new RegExp(`Не классифицировано по реестрам: ${16384-withMachine.size}; известных данных вне кода: ${withData.size-codeSet.size}; машинных границ: ${withMachine.size-withData.size}\\.`));
});
