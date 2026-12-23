// Build a conservative, address-based index. A label or overlap is never a
// proof of an independent procedure, supported entry, or completed test.
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const ROOT = new URL('../', import.meta.url);
const LABEL_FILES = ['268c-392d', '4000-4fff', '5000-5fff', '6000-6fff', '7000-7fff'];
const REGISTRY = 'docs/rom-addresses.md';
const INVENTORY = 'docs/rom-inventory.md';
const SUMMARY = 'docs/research/remaining-work-index.md';
const DATA = 'docs/rom-data.md';
const IMPORT_LEADS = 'docs/research/oracle-import-leads.md';

export function addresses(column) {
  const result = new Set();
  const range = /\$?([\da-f]{4})\s*[–-]\s*\$?([\da-f]{4})/gi;
  for (const [, first, last] of column.matchAll(range)) {
    const begin = parseInt(first, 16), end = parseInt(last, 16);
    if (begin > end) throw new RangeError(`Reversed range: ${first}–${last}`);
    for (let address = begin; address <= end; address++) result.add(address);
  }
  for (const [, single] of column.replace(range, ' ').matchAll(/(?<![\da-f])\$?([\da-f]{4})(?![\da-f])/gi)) result.add(parseInt(single, 16));
  return result;
}

export function parseRows(text) {
  return text.split('\n').flatMap((line, index) => {
    if (!/^\|\s*`/.test(line)) return [];
    const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
    if (cells.length < 2) return [];
    return [{ line: index + 1, column: cells[0], addresses: addresses(cells[0]), text: cells.slice(1).join(' | ') }];
  });
}

export function parseLabels(files) {
  const labels = [];
  for (const { path, text } of files) for (const line of text.split('\n')) {
    const match = /^\|\s*\[([CJ])([\dA-F]{4})\]\(([^)]+)\)/.exec(line);
    if (match) labels.push({ label: `${match[1]}${match[2]}`, address: parseInt(match[2], 16), source: match[3], index: path });
  }
  const duplicates = new Set();
  for (const label of labels) {
    if (duplicates.has(label.label)) throw new Error(`Duplicate label: ${label.label}`);
    duplicates.add(label.label);
  }
  return labels.sort((a, b) => a.address - b.address || a.label.localeCompare(b.label));
}

function linkedNames(text, kind) {
  const pattern = kind === 'js'
    ? /(?:\.\.\/)+(?:src\/(?:rom|core)\/)([\w.-]+\.mjs)/g
    : /(?:\.\.\/)+(?:tests\/oracle\/)([\w.-]+\.mjs)/g;
  return [...new Set([...text.matchAll(pattern)].map(match => match[1]))];
}

export function buildCrosswalk({ labels, registry, inventory, summary, data, leads = [], jsPaths, testNames }) {
  const jsByName = new Map();
  for (const path of jsPaths) {
    const name = path.split('/').at(-1);
    if (jsByName.has(name)) throw new Error(`Ambiguous JavaScript basename: ${name}`);
    jsByName.set(name, path);
  }
  return labels.map(label => {
    const at = rows => rows.filter(row => row.addresses.has(label.address));
    const reg = at(registry), inv = at(inventory), summaries = at(summary), dataRows = at(data);
    const js = [...new Set(reg.flatMap(row => linkedNames(row.text, 'js')).map(name => jsByName.get(name)).filter(Boolean))].sort();
    const testSources = new Map();
    for (const [source, rows] of [[REGISTRY, reg], [INVENTORY, inv], [SUMMARY, summaries], [IMPORT_LEADS, at(leads)]]) for (const row of rows) {
      for (const name of linkedNames(row.text, 'test')) if (testNames.has(name)) {
        if (!testSources.has(name)) testSources.set(name, new Set());
        testSources.get(name).add(`${source}:${row.line}`);
      }
    }
    const namedTests = js.map(path => path.split('/').at(-1).replace(/\.mjs$/, '-check.mjs')).filter(name => testNames.has(name) && !testSources.has(name));
    return { ...label, js, namedTests, registryRows: reg.map(row => row.line), inventoryRows: inv.map(row => row.line), dataRows: dataRows.map(row => row.line), tests: [...testSources].sort(([a],[b]) => a.localeCompare(b)).map(([name,sources]) => ({ name, sources: [...sources].sort() })) };
  });
}

export function renderCrosswalk(rows) {
  const header = `# Кандидаты входов C/J: сопоставление по адресам\n\nАвтоматическое сопоставление индексов меток исходного листинга для \`$268C–$392D\` и \`$4000–$7FFF\` с [диапазонами JavaScript](../rom-addresses.md), [начальным реестром контрактов](../rom-inventory.md), [общей сверкой](remaining-work-index.md) и [каталогом данных](../rom-data.md). Входы C/J — **метки, а не число процедур**. Нижние BIOS-вызовы вне \`$268C–$392D\`, таблицы и другие типы меток этим указателем не исчерпаны. Прямые и косвенные вызовы, смысл входа, границы функций и фактическую поддержку необходимо проверять отдельно. Интервал может охватывать встроенные данные или другой вход.\n\nСсылки на тесты найдены только как явные ссылки в совпавших по адресу строках реестра, контракта, общей сверки и отчёта о кандидатах прямого импорта. Это кандидаты для проверки: ссылка на тест группы не доказывает запуск этого входа, выполнение ветвей, прежний результат или его применимость к этой метке. Дополнительно показаны тесты с совпадающим именем JS, отдельно от явных ссылок. Их имя не доказывает выполнение входа. Если кандидат не найден, результат **не установлен**; отсутствие кандидата не доказывает отсутствия теста. «Строка» — номер на момент генерации; связи требуется обновлять после изменения исходных документов. Ссылка на контракт обозначает пересечение поля адреса, а не подтверждённый индивидуальный контракт. Для всех строк поддержка самостоятельного входа, ветви, косвенные переходы и завершённость проверки **не установлены**.\n\nВоспроизведение: \`node scripts/candidate-label-crosswalk.mjs > docs/research/candidate-label-crosswalk.md\`. Никакие тесты WebMSX при генерации не запускаются. Рабочие задачи: [#3438](http://localhost:8080/work_packages/3438), [#3445](http://localhost:8080/work_packages/3445), [#3441](http://localhost:8080/work_packages/3441).\n\n| Метка в листинге | Кандидат JS по диапазону | Кандидат контракта | Явные ссылки на тесты группы и источник | Пересечение данных |\n|---|---|---|---|---|\n`;
  const table = rows.map(row => {
    const js = row.js.length ? row.js.map(path => `[${path.split('/').at(-1)}](../../${path})`).join(', ') : 'Не установлено';
    const contracts = row.inventoryRows.length ? row.inventoryRows.map(line => `[строка ${line}](../rom-inventory.md)`).join(', ') : 'Не установлено';
    const tests = row.tests.length ? row.tests.map(test => `[${test.name}](../../tests/oracle/${test.name}) (${test.sources.map(s => `\`${s}\``).join(', ')})`).join(', ') : 'Не установлено';
    const namedTests = row.namedTests.length ? row.namedTests.map(name => `[${name}](../../tests/oracle/${name})`).join(', ') : 'Не обнаружено';
    const data = row.dataRows.length ? `[пересечение](../rom-data.md), строки ${row.dataRows.join(', ')}` : 'Не обнаружено по полю адреса';
    return `| [${row.label}](${row.source}) | ${js} | ${contracts} | ${tests}${row.namedTests.length ? `; по имени JS: ${namedTests}` : ''} | ${data} |`;
  }).join('\n');
  return `${header}${table}\n`;
}

async function main() {
  const load = path => readFile(new URL(path, ROOT), 'utf8');
  const files = await Promise.all(LABEL_FILES.map(async base => ({ path: `docs/research/${base}.md`, text: await load(`docs/research/${base}.md`) })));
  const [registry, inventory, summary, data, leads, romFiles, coreFiles, oracleFiles] = await Promise.all([
    load(REGISTRY), load(INVENTORY), load(SUMMARY), load(DATA), load(IMPORT_LEADS),
    readdir(new URL('src/rom/', ROOT)), readdir(new URL('src/core/', ROOT)), readdir(new URL('tests/oracle/', ROOT)),
  ]);
  const jsPaths = [...romFiles.map(file => `src/rom/${file}`), ...coreFiles.map(file => `src/core/${file}`)];
  const result = buildCrosswalk({ labels: parseLabels(files), registry: parseRows(registry.split('## Исследование диапазонов')[0]), inventory: parseRows(inventory), summary: parseRows(summary), data: parseRows(data), leads: parseRows(leads), jsPaths, testNames: new Set(oracleFiles) });
  process.stdout.write(renderCrosswalk(result));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
