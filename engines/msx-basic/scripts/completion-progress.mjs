import { readFile } from 'node:fs/promises';

// A linked detailed audit is evidence of analysis, not a fully verified block.
const names = ['4000', '5000', '6000', '7000'];
const results = [];
for (const name of names) {
  const text = await readFile(new URL(`../docs/research/completion-${name}.md`, import.meta.url), 'utf8');
  const rows = [...text.matchAll(/^\| `([\dA-F]{4})–([\dA-F]{4})` \| (.*) \|$/gm)];
  for (const row of rows) {
    const cols = row[3].split('|').map(s => s.trim());
    const audit = cols[0].match(/\[Аудит\]\((accept-[\da-f]+\.md)\)/i);
    if (audit) await readFile(new URL(`../docs/research/${audit[1]}`, import.meta.url));
    const status = cols.map(c => c.match(/^(Частично|Проверено|Принято)(?:$|\s|:)/)?.[1]).find(Boolean);
    if (!status) throw new Error(`Missing status for ${row[1]}–${row[2]}`);
    results.push({range:`${row[1]}–${row[2]}`, detailed:!!audit, accepted:status === 'Проверено' || status === 'Принято'});
  }
}
const detailed = results.filter(r => r.detailed).length, accepted = results.filter(r => r.accepted).length;
console.log(`Подробно разобрано: ${detailed} из ${results.length} блоков (${(100*detailed/results.length).toFixed(1)}%); осталось разобрать: ${results.length-detailed}.`);
console.log(`Полностью принято: ${accepted} из ${results.length} блоков; остальные требуют проверки или доработки.`);
console.log('Блоки разного размера: это прогресс разбора, а не процент готовности интерпретатора или прогноз срока.');
