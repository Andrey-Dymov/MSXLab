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

const registers = new Set(['A', 'B', 'C', 'D', 'E', 'H', 'L', 'AF', 'BC', 'DE', 'HL', 'IX', 'IY', 'SP', 'NZ', 'Z', 'NC', 'PO', 'PE', 'P', 'M', 'I', 'R']);

function valueOf(text, symbols) {
  const value = text.trim().toUpperCase();
  if (/^\$[0-9A-F]+$/.test(value)) return parseInt(value.slice(1), 16);
  if (/^\d+$/.test(value)) return Number(value);
  const address = /^[CIJT]([0-9A-F]{4})$/.exec(value);
  if (address) return parseInt(address[1], 16);
  return symbols.get(value) ?? null;
}

function operandTokens(text) {
  const compact = text.toUpperCase().replace(/\s+/g, '');
  const tokens = compact.match(/\$[0-9A-F]+|[A-Z_.$][A-Z0-9_.$]*|[0-9][0-9A-F]*|[,()+-]/g) ?? [];
  return tokens.join('') === compact ? tokens : null;
}

// Rendered operands are checked conservatively. Ambiguous symbols remain unknown.
function sameOperands(source, rendered, symbols) {
  const expected = operandTokens(source), actual = operandTokens(rendered);
  if (!expected || !actual || expected.length !== actual.length) return false;
  return expected.every((token, index) => {
    const observed = actual[index];
    if (registers.has(token)) return token === observed;
    const value = valueOf(token, symbols);
    if (value !== null) {
      if (registers.has(observed) || !/^\$?[0-9A-F]+$/.test(observed)) return false;
      return value === parseInt(observed.replace(/^\$/, ''), 16);
    }
    return /^[,()+-]$/.test(token) && token === observed;
  });
}

function directiveBytes(mnemonic, operand, symbols) {
  const parts = splitOperands(operand);
  if (!parts) return null;
  if (mnemonic === 'DEFS') {
    const count = valueOf(parts[0], symbols), fill = parts[1] === undefined ? null : valueOf(parts[1], symbols);
    if (count === null || fill === null || count < 0 || count > 0x10000 || fill < 0 || fill > 255) return null;
    return Array(count).fill(fill);
  }
  const bytes = [];
  for (const part of parts) {
    const literal = /^(["'])(.*?)\1$/.exec(part);
    if (literal && mnemonic !== 'DEFW') {
      const decoded = literal[2].replace(/\\(.)/g, '$1');
      if ([...decoded].some(c => c.charCodeAt(0) > 0x7f)) return null;
      bytes.push(...[...decoded].map(c => c.charCodeAt(0)));
      continue;
    }
    const value = valueOf(part, symbols);
    const max = mnemonic === 'DEFW' ? 0xffff : 0xff;
    if (value === null || value < 0 || value > max) return null;
    bytes.push(value & 255);
    if (mnemonic === 'DEFW') bytes.push(value >>> 8);
  }
  return bytes;
}

export function classifySource({ source, rom, decode, start = 0x4000, end = 0x8000 }) {
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > rom.length) throw new RangeError('Invalid ROM interval');
  const lines = source.split(/\r?\n/);
  const symbols = new Map();
  for (const raw of lines) {
    const line = withoutComment(raw).trim();
    const match = /^DEFC\s+([A-Z_][\w.]*)\s*=\s*(\$[0-9A-F]+|\d+)$/i.exec(line);
    if (match) symbols.set(match[1].toUpperCase(), valueOf(match[2], symbols));
  }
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
  const claimed = new Uint8Array(end - start);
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
      let size, kind, verification;
      if (['DEFB', 'DEFM', 'DEFW', 'DEFS'].includes(mnemonic)) {
        // A DB/DEFB byte can itself be executed or be an inline operand.
        // Record only the source directive, not a conclusion that it is data.
        size = directiveLength(mnemonic, operand); kind = 'source-directive';
        const bytes = directiveBytes(mnemonic, operand, symbols);
        verification = bytes !== null && bytes.length === size
          && bytes.every((byte, offset) => rom[pc + offset] === byte);
      } else {
        const instruction = decode(rom, pc);
        size = instruction.size; kind = 'source-instruction';
        if (instruction.text.split(/\s/)[0].toUpperCase() !== mnemonic) {
          reason = `мнемоника в строке ${item.line}: ${mnemonic} / ${instruction.text}`; break;
        }
        const rendered = instruction.text.slice(mnemonic.length).trim();
        verification = sameOperands(operand, rendered, symbols);
      }
      if (!Number.isSafeInteger(size) || size <= 0 || pc + size > bound) { reason = `длина в строке ${item.line}`; break; }
      entries.push({ pc, size, kind: verification ? kind : 'unknown', sourceLine: item.line,
        reason: verification ? undefined : 'операнды или байты данных не подтверждены' });
      pc += size;
    }
    if (reason || pc !== bound || !entries.length) {
      rejected++;
      issues.push({ address: block.address, endExclusive: bound, sourceLine: block.line,
        reason: reason || (entries.length ? `расчётный конец $${pc.toString(16)} не совпал с $${bound.toString(16)}` : 'пустой блок') });
      continue;
    }
    for (const item of entries) for (let a = item.pc; a < item.pc + item.size; a++) {
      cells[a - start] = claimed[a - start]
        ? { kind: 'unknown', reason: 'пересекающиеся блоки' }
        : { kind: item.kind, sourceLine: item.sourceLine, anchor: block.address, reason: item.reason };
      claimed[a - start] = 1;
    }
    accepted++;
  }
  const counts = { 'source-instruction': 0, 'source-directive': 0, unknown: 0 };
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
  console.log(JSON.stringify({ romSha1: hash, sourceSha256: createHash('sha256').update(source).digest('hex'), methodology: 'Source annotation only; anchored lengths, instruction mnemonics and resolvable rendered operands or literal data bytes checked. Unresolved expressions and mismatches remain unknown. Decoder correctness is assumed. Inline bytes may be parameters or executable opcodes rather than ordinary data.', ...result }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => { console.error(error.message); process.exitCode = 1; });
}
