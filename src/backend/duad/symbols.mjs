// DUAD symbol table: 9-byte records sorted by unsigned 16-bit address.
// Physical order is retained; LE reassigns a name in place even if this breaks sorting.
const word = x => Number(x) & 65535;
const bytesOf = input => typeof input === 'string'
  ? Array.from(input, c => c.charCodeAt(0) & 255) : Array.from(input ?? [], x => x & 255);
const fixedName = input => { const b = bytesOf(input).slice(0, 6); while (b.length < 6) b.push(32); return String.fromCharCode(...b); };
const upper = x => x >= 97 && x < 123 ? x - 32 : x;
export function normalizeSymbolName(input) {
  const bytes = bytesOf(input), out = [];
  for (let i = 0; i < 6 && i < bytes.length && bytes[i]; i++) out.push(upper(bytes[i]));
  while (out.length < 6) out.push(32);
  return String.fromCharCode(...out);
}
export function autoSymbolName(address) {
  return 'L0' + word(address).toString(16).toUpperCase().padStart(4, '0');
}
export function formatNumericAddress(address) {
  const text = word(address).toString(16).toUpperCase().padStart(4, '0');
  return (/^[A-F]/.test(text) ? '0' : '') + text + 'H';
}
export function displaySymbolName(name) {
  return String.fromCharCode(...bytesOf(name).slice(0, 6)).split(/[\x00 ]/, 1)[0];
}
export class Symbols {
  constructor({ symbols = [], symbolRanges = [], freeBytes = Infinity, capacity, sortInitial = false } = {}) {
    this.symbols = symbols.map(s => ({address:word(s.address), name:fixedName(s.name)}));
    if (sortInitial) this.symbols.sort((a, b) => a.address - b.address);
    this.symbolRanges = symbolRanges.map(r => ({start:word(r.start), end:word(r.end)}));
    this.freeBytes = capacity === undefined ? freeBytes : Math.max(0, capacity - this.symbols.length) * 9;
    this.failed = false;
  }
  // Faithful binary search from $9A3D. Duplicate addresses need not return first match.
  search(address) {
    address = word(address);
    let low = 0, high = this.symbols.length;
    if (!high) return {found:false, index:0};
    while (true) {
      let index = ((high - low) >>> 1) + low;
      const record = this.symbols[index];
      if (record.address === address) return {found:true, index};
      if (record.address > address) {
        if (low === index) return {found:false, index};
        high = index;
      } else {
        index++;
        if (high === index) return {found:false, index};
        low = index;
      }
    }
  }
  lookup(address) {
    const found = this.search(address);
    return found.found ? this.symbols[found.index] : null;
  }
  format(address) {
    const record = this.lookup(address);
    return record ? displaySymbolName(record.name) : formatNumericAddress(address);
  }
  // $9AE5 itself does not deduplicate. Exactly 9 free bytes are sufficient.
  insert(address, name) {
    const found = this.search(address);
    if (this.freeBytes < 9) return null;
    const record = {address:word(address), name:fixedName(name)};
    this.symbols.splice(found.index, 0, record);
    this.freeBytes -= 9;
    return record;
  }
  // $98A2: existing labels are retained; only inclusive RS ranges permit auto labels.
  collect(address) {
    address = word(address);
    const present = this.lookup(address);
    if (present) return present;
    if (!this.symbolRanges.some(r => r.start <= address && address <= r.end)) return null;
    const record = this.insert(address, autoSymbolName(address));
    if (!record) this.failed = true; // Original clears BD76 and aborts the collection pass.
    return record;
  }
  clear() {
    this.freeBytes += this.symbols.length * 9;
    this.symbols = [];
    this.failed = false;
  }
  deleteAddress(address) {
    const found = this.search(address);
    if (!found.found) return false;
    this.symbols.splice(found.index, 1);
    this.freeBytes += 9;
    return true;
  }
  deleteName(name) {
    name = normalizeSymbolName(name);
    const index = this.symbols.findIndex(s => s.name === name);
    if (index < 0) return false;
    this.symbols.splice(index, 1);
    this.freeBytes += 9;
    return true;
  }
  // LE deletes the target address first. Reassigning an existing name does NOT sort.
  define(address, name) {
    address = word(address);
    name = normalizeSymbolName(name);
    this.deleteAddress(address);
    const present = this.symbols.find(s => s.name === name);
    if (present) { present.address = address; return present; }
    return this.insert(address, name);
  }
  addRange(start, end) {
    start = word(start); end = word(end);
    if (end < start) [start, end] = [end, start];
    if (this.freeBytes < 4) return null;
    const range = {start, end};
    this.symbolRanges.push(range);
    this.freeBytes -= 4;
    return range;
  }
  deleteRange(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.symbolRanges.length || index >= 0x332c) return false;
    this.symbolRanges.splice(index, 1);
    this.freeBytes += 4;
    return true;
  }
  clearRanges() {
    this.freeBytes += this.symbolRanges.length * 4;
    this.symbolRanges = [];
  }
  records() { return this.symbols.map(s => ({...s})); }
  ranges() { return this.symbolRanges.map(r => ({...r})); }
  recordBytes() {
    return this.symbols.flatMap(s => [s.address & 255, s.address >>> 8, ...bytesOf(s.name), 0]);
  }
  static fromMemory(memory, {tableStart, tableEnd, rangeStart, rangeEnd, ...options}) {
    const readWord = a => memory[a & 65535] | memory[(a + 1) & 65535] << 8;
    const symbols = [], symbolRanges = [];
    for (let a = tableStart; a < tableEnd; a += 9) symbols.push({address:readWord(a),name:String.fromCharCode(...memory.slice(a + 2, a + 8))});
    for (let a = rangeStart; a < rangeEnd; a += 4) symbolRanges.push({start:readWord(a),end:readWord(a + 2)});
    return new Symbols({symbols,symbolRanges,freeBytes:tableStart - rangeEnd,...options});
  }
}
