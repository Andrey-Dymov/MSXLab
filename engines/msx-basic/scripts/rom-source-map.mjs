import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { stripTypeScriptTypes } from 'node:module';

// The result describes source annotations, not executed control flow or compatibility.
function withoutComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote && c === '\\') { i++; continue; }
    if (quote && c === quote) { quote = null; continue; }
    if (!quote && (c === '"' || c === "'")) { quote = c; continue; }
    if (!quote && c === ';') return line.slice(0, i);
  }
  return line;
}

function splitOperands(value) {
  const parts = [];
  let quote = null, start = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (quote && c === '\\') { i++; continue; }
    if (quote && c === quote) { quote = null; continue; }
    if (!quote && (c === '"' || c === "'")) { quote = c; continue; }
    if (!quote && c === ',') { parts.push(value.slice(start, i).trim()); start = i + 1; }
  }
  if (quote) return null;
  parts.push(value.slice(start).trim());
  return parts.every(Boolean) ? parts : null;
}

function directiveLength(mnemonic, operand) {
  const parts = splitOperands(operand);
  if (!parts) return null;
  if (mnemonic === 'DEFS') {
    const n = parts[0];
    if (!/^(?:\d+|\$[\da-f]+)$/i.test(n)) return null;
    return n.startsWith('$') ? parseInt(n.slice(1), 16) : Number(n);
  }
  let size = 0;
  for (const part of parts) {
    if (mnemonic === 'DEFW') { size += 2; continue; }
    const literal = /^(["'])(.*?)\1$/.exec(part);
    if (literal) {
      const decoded = literal[2].replace(/\\(.)/g, '$1');
      if ([...decoded].some(c => c.charCodeAt(0) > 0x7f)) return null;
      size += decoded.length;
    } else size++;
  }
  return size;
}

export function classifySource({ source, rom, decode, start = 0x4000, end = 0x8000 }) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > rom.length) throw new RangeError('Invalid ROM interval');
  const lines = source.split(/\r?\n/);
  const blocks = [];
  let depth = 0, current = null;
  for (let i = 0; i < lines.length; i++) {
    const line = withoutComment(lines[i]).trim();
    if (/^IF\b/i.test(line)) depth++;
    const anchor = /^([A-Z])([0-9A-F]{4}):\s*(.*)$/i.exec(line);
    if (anchor) {
      const address = parseInt(anchor[2], 16);
      if (current) blocks.push(current);
      current = { address, line: i + 1, conditional: depth > 0, entries: [] };
      if (anchor[3]) current.entries.push({ text: anchor[3], line: i + 1 });
    } else if (current && line) {
      if (depth || /^(IF|ELSE|ENDIF)\b/i.test(line)) current.conditional = true;
      current.entries.push({ text: line.replace(/^[\w.]+:\s*/, ''), line: i + 1 });
    }
    if (/^ENDIF\b/i.test(line)) depth = Math.max(0, depth - 1);
  }
  if (current) blocks.push(current);
  const cells = Array.from({ length: end - start }, () => ({ kind: 'unknown', reason: 'нет подтверждённого якоря' }));
  let accepted = 0, rejected = 0;
  const issues = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i], next = blocks[i + 1]?.address;
    if (block.address < start || block.address >= end) continue;
    const bound = next !== undefined && next > block.address ? Math.min(next, end) : null;
    if (bound === null || block.conditional) {
      rejected++;
      issues.push({ address: block.address, sourceLine: block.line, reason: bound === null ? 'нет следующей возрастающей метки' : 'неопределённая условная сборка' });
      continue;
    }
    let pc = block.address, reason = '', entries = [];
    for (const item of block.entries) {
      const match = /^([A-Z][A-Z0-9]*)\b\s*(.*)$/i.exec(item.text);
      if (!match) { reason = `неизвестная строка ${item.line}`; break; }
      const sourceMnemonic = match[1].toUpperCase(), operand = match[2];
      const mnemonic = { DB: 'DEFB', DW: 'DEFW', DM: 'DEFM', DS: 'DEFS' }[sourceMnemonic] ?? sourceMnemonic;
      if (['PUBLIC', 'EXTERN', 'DEFC', 'EQU', 'END', 'ORG', 'INCLUDE'].includes(mnemonic)) { reason = `директива ${mnemonic}`; break; }
      let size, kind;
      if (['DEFB', 'DEFM', 'DEFW', 'DEFS'].includes(mnemonic)) {
        size = directiveLength(mnemonic, operand); kind = 'source-data';
      } else {
        const instruction = decode(rom, pc);
        size = instruction.size; kind = 'source-instruction';
        if (instruction.text.split(/\s/)[0].toUpperCase() !== mnemonic) {
          reason = `мнемоника в строке ${item.line}: ${mnemonic} / ${instruction.text}`; break;
        }
      }
      if (!Number.isSafeInteger(size) || size <= 0 || pc + size > bound) { reason = `длина в строке ${item.line}`; break; }
      entries.push({ pc, size, kind, sourceLine: item.line });
      pc += size;
    }
    if (reason || pc !== bound || !entries.length) {
      rejected++;
      issues.push({ address: block.address, endExclusive: bound, sourceLine: block.line,
        reason: reason || (entries.length ? `расчётный конец $${pc.toString(16)} не совпал с $${bound.toString(16)}` : 'пустой блок') });
      continue;
    }
    for (const item of entries) for (let a = item.pc; a < item.pc + item.size; a++) {
      const previous = cells[a - start];
      cells[a - start] = previous.kind !== 'unknown' || previous.reason === 'пересекающиеся блоки'
        ? { kind: 'unknown', reason: 'пересекающиеся блоки' }
        : { kind: item.kind, sourceLine: item.sourceLine, anchor: block.address };
    }
    accepted++;
  }
  const counts = { 'source-instruction': 0, 'source-data': 0, unknown: 0 };
  for (const cell of cells) counts[cell.kind]++;
  const spans = [];
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i], previous = spans.at(-1);
    if (previous && previous.kind === cell.kind && previous.sourceLine === cell.sourceLine && previous.anchor === cell.anchor && previous.reason === cell.reason) previous.end = start + i;
    else spans.push({ start: start + i, end: start + i, ...cell });
  }
  return { start, endExclusive: end, counts, acceptedBlocks: accepted, rejectedBlocks: rejected, issues, spans };
}

async function run() {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error('Usage: node scripts/rom-source-map.mjs <basic2.asm> <msx1-pal.bios>');
  const [source, rom, opcodes, tsSource] = await Promise.all([
    readFile(args[0], 'utf8'), readFile(args[1]),
    readFile(new URL('../../../src/backend/opcodes.json', import.meta.url), 'utf8'),
    readFile(new URL('../../../src/backend/disassemble.ts', import.meta.url), 'utf8'),
  ]);
  const hash = createHash('sha1').update(rom).digest('hex');
  if (rom.length !== 32768 || hash !== 'e998f0c441f4f1800ef44e42cd1659150206cf79') throw new Error('Unexpected MSX1 PAL BIOS');
  const input = tsSource.replace("import tables from './opcodes.json';", `const tables = ${opcodes};`);
  if (input === tsSource) throw new Error('MSX Lab decoder import changed');
  const js = stripTypeScriptTypes(input, { mode: 'strip' });
  const { decode } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
  const result = classifySource({ source, rom, decode });
  console.log(JSON.stringify({ romSha1: hash, sourceSha256: createHash('sha256').update(source).digest('hex'), methodology: 'Source annotation only; instruction mnemonic and anchored lengths checked. Operands and data bytes not verified; unclassified areas remain unknown. Inline bytes may be parameters rather than ordinary data.', ...result }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => { console.error(error.message); process.exitCode = 1; });
}
