export const REGIONS = [
  { start: 0x0000, end: 0x3fff, label: 'BIOS и процедуры BASIC' },
  { start: 0x4000, end: 0x7fff, label: 'ROM BASIC' },
  { start: 0xf000, end: 0xffff, label: 'Верхняя область памяти' },
];

// Only the first table lists covered code and data; later research is not coverage.
export function parseAddressList(markdown, documentUrl) {
  const table = markdown.split(/^## /m, 1)[0];
  const entries = [];
  for (const row of table.split('\n')) {
    const data = row.match(/^\|\s*((?:`[^`]+`\s*,?\s*)+)\|\s*Данные\s*—\s*\[([^\]]+)\]\(([^)]+)\)\s*\|\s*(.*?)\s*\|\s*$/);
    if (data) {
      const ranges = data[1].replaceAll('`', '').split(',').map(part => {
        const range = part.trim().match(/^\$?([0-9a-f]{4})(?:\s*[–-]\s*\$?([0-9a-f]{4}))?$/i);
        if (!range) throw new Error(`Не удалось прочитать диапазон: ${part}`);
        const start = parseInt(range[1], 16), end = parseInt(range[2] ?? range[1], 16);
        if (end < start) throw new Error(`Неверный диапазон: ${part}`);
        return { start, end };
      });
      const url = new URL(data[3], documentUrl);
      if (url.origin !== new URL(documentUrl).origin || !url.pathname.endsWith('/docs/rom-data.md')) throw new Error('Недопустимая ссылка на реестр данных');
      entries.push({ ranges, name: data[2], url: url.href, description: data[4], type: 'data' });
      continue;
    }
    const match = row.match(/^\|\s*`([^`]+)`\s*\|\s*((?:\[[^\]]+\]\([^)]+\)\s*,?\s*)+)\|\s*(.*?)\s*\|\s*$/);
    if (!match) continue;
    const ranges = match[1].split(',').map(part => {
      const range = part.trim().match(/^\$?([0-9a-f]{4})(?:\s*[–-]\s*\$?([0-9a-f]{4}))?$/i);
      if (!range) throw new Error(`Не удалось прочитать диапазон: ${part}`);
      const start = parseInt(range[1], 16), end = parseInt(range[2] ?? range[1], 16);
      if (end < start) throw new Error(`Неверный диапазон: ${part}`);
      return { start, end };
    });
    for (const link of match[2].matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
      const url = new URL(link[2], documentUrl);
      if (url.origin !== new URL(documentUrl).origin || !url.pathname.endsWith('.mjs')) throw new Error('Недопустимая ссылка на JavaScript');
      entries.push({ ranges, name: link[1], url: url.href, description: match[3] });
    }
  }
  if (!entries.length) throw new Error('Не найдены перенесённые диапазоны');
  return entries;
}

export function indexEntries(entries) {
  const addresses = Array.from({ length: 0x10000 }, () => []);
  for (const entry of entries) for (const { start, end } of entry.ranges) {
    for (let address = start; address <= end; address++) addresses[address].push(entry);
  }
  return addresses;
}

export const hex = address => `$${address.toString(16).toUpperCase().padStart(4, '0')}`;

// An address contributes once, even when procedures overlap.
export function coverage(index, region) {
  let covered = 0;
  for (let address = region.start; address <= region.end; address++) if (index[address].length) covered++;
  const total = region.end - region.start + 1;
  return { covered, total, percent: 100 * covered / total };
}

export const RECENT_MS = 5 * 60 * 1000;

// Track the visible meaning of each covered address, including overlapping entries.
export function updateActivity(previous, index, recent, now) {
  const signatures = {};
  const updated = {};
  for (let address = 0; address < index.length; address++) {
    const code = index[address].filter(entry => entry.type !== 'data');
    if (!code.length) continue;
    const signature = JSON.stringify(code.map(entry => [entry.name, entry.url, entry.description, entry.ranges]).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))));
    signatures[address] = signature;
    if (previous && previous[address] !== signature) updated[address] = now;
    else if (Number.isFinite(recent?.[address]) && now >= recent[address] && now - recent[address] < RECENT_MS) updated[address] = recent[address];
  }
  return { signatures, recent: updated };
}

