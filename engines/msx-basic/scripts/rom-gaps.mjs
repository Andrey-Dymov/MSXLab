// Ranges absent from the transferred-routine registry. These may contain data,
// unported code, or unregistered work; source review is required for each gap.
import { readFile } from 'node:fs/promises';
const text=await readFile(new URL('../docs/rom-addresses.md',import.meta.url),'utf8');
const covered=new Uint8Array(0x4000);
for(const row of text.split('## Исследование диапазонов')[0].split('\n')){
  if(!row.startsWith('| `')||!/\.\.\/src\/(?:rom|core)\//.test(row))continue;
  const column=row.split('|')[1];
  for(const match of column.matchAll(/([\dA-F]{4})\s*[–-]\s*([\dA-F]{4})/gi)){
    const first=Math.max(0x4000,parseInt(match[1],16)),last=Math.min(0x7fff,parseInt(match[2],16));
    for(let address=first;address<=last;address++)covered[address-0x4000]=1;
  }
  const singles=column.replace(/[\dA-F]{4}\s*[–-]\s*[\dA-F]{4}/gi,'');
  for(const match of singles.matchAll(/(?<![\dA-F])([\dA-F]{4})(?![\dA-F])/gi)){
    const address=parseInt(match[1],16);if(address>=0x4000&&address<=0x7fff)covered[address-0x4000]=1;
  }
}
// The data registry is a separate classification, never transferred code.
// Keep the default output compatible; --unclassified omits known data.
let knownData = 0;
if (process.argv.includes('--unclassified')) {
  const data = await readFile(new URL('../docs/rom-data.md', import.meta.url), 'utf8');
  for (const row of data.split('\n')) {
    if (!row.startsWith('| `')) continue;
    const column = row.split('|')[1];
    for (const match of column.matchAll(/([\dA-F]{4})\s*[–-]\s*([\dA-F]{4})/gi)) {
      const first = Math.max(0x4000, parseInt(match[1], 16));
      const last = Math.min(0x7fff, parseInt(match[2], 16));
      for (let address = first; address <= last; address++) {
        if (!covered[address - 0x4000]) { covered[address - 0x4000] = 1; knownData++; }
      }
    }
    const singles = column.replace(/[\dA-F]{4}\s*[–-]\s*[\dA-F]{4}/gi, '');
    for (const match of singles.matchAll(/(?<![\dA-F])([\dA-F]{4})(?![\dA-F])/gi)) {
      const address = parseInt(match[1], 16);
      if (address >= 0x4000 && address <= 0x7fff && !covered[address - 0x4000]) {
        covered[address - 0x4000] = 1; knownData++;
      }
    }
  }
}
let machineCode = 0;
if (process.argv.includes('--unclassified')) {
  const machine = await readFile(new URL('../docs/rom-machine-code.md', import.meta.url), 'utf8');
  for (const row of machine.split('\n')) {
    if (!row.startsWith('| `')) continue;
    const column = row.split('|')[1];
    for (const match of column.matchAll(/([\dA-F]{4})\s*[–-]\s*([\dA-F]{4})/gi)) {
      const first = Math.max(0x4000, parseInt(match[1], 16));
      const last = Math.min(0x7fff, parseInt(match[2], 16));
      for (let address = first; address <= last; address++) {
        if (!covered[address - 0x4000]) { covered[address - 0x4000] = 1; machineCode++; }
      }
    }
  }
}
const hex=n=>n.toString(16).toUpperCase().padStart(4,'0');
let count=0;
for(let i=0;i<covered.length;){
  if(covered[i]){i++;continue;}
  const start=i;while(i<covered.length&&!covered[i])i++;
  count+=i-start;console.log(`${hex(start+0x4000)}–${hex(i+0x3fff)} (${i-start} байт)`);
}
console.log(process.argv.includes('--unclassified')
  ? `Не классифицировано по реестрам: ${count}; известных данных вне кода: ${knownData}; машинных границ: ${machineCode}. Требуется проверка каждого диапазона.`
  : `Всего вне реестра: ${count}; код и данные не различаются.`);
