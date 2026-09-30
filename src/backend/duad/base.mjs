// DUAD's base Z80 decoder, reconstructed from $9059/$9B61/$93DC/$A19D/$A1E3.
// ctx.read() supplies bytes AFTER opcode. ctx.address is the logical opcode address.
export const REGISTER8 = ['B', 'C', 'D', 'E', 'H', 'L', '(HL)', 'A'];
export const REGISTER16 = ['BC', 'DE', 'HL', 'SP'];
export const PUSH_POP_REGISTER16 = ['BC', 'DE', 'HL', 'AF'];
export const CONDITIONS = ['NZ', 'Z', 'NC', 'C', 'PO', 'PE', 'P', 'M'];
export const ALU_PREFIX = ['ADD\tA,', 'ADC\tA,', 'SUB\t', 'SBC\tA,', 'AND\t', 'XOR\t', 'OR\t', 'CP\t'];
export function hexLiteral(value, digits) {
  const text = (value & (digits === 2 ? 255 : 65535)).toString(16).toUpperCase().padStart(digits, '0');
  return (/^[A-F]/.test(text) ? '0' : '') + text + 'H';
}
export function decodeBase(opcode, ctx) {
  const op = opcode & 255, x = op >>> 6, y = op >>> 3 & 7, z = op & 7, p = y >>> 1, q = y & 1;
  let length = 1;
  const next = () => { length++; return ctx.read() & 255; };
  const word = () => { const lo = next(); return lo | next() << 8; };
  const byteText = value => ctx.formatByte ? ctx.formatByte(value) : hexLiteral(value, 2);
  const addressText = (value, kind) => ctx.formatAddress ? ctx.formatAddress(value & 65535, {kind}) : hexLiteral(value, 4);
  const immediateWordText = value => ctx.options?.symbolizeImmediate16
    ? addressText(value, 'immediate16') : hexLiteral(value, 4);
  const result = (text, target) => ({text, length, supported:true, ...(target === undefined ? {} : {target:target & 65535})});
  if ([0xcb, 0xed, 0xdd, 0xfd].includes(op)) return {text:'DEFB\t' + byteText(op), length:1, supported:false};
  if (x === 0) {
    if (z === 0) {
      if (y === 0) return result('NOP');
      if (y === 1) return result("EX\tAF,AF'");
      const displacement = next();
      const target = ((ctx.address ?? 0) + 2 + (displacement < 128 ? displacement : displacement - 256)) & 65535;
      const prefix = ['DJNZ\t', 'JR\t', 'JR\tNZ,', 'JR\tZ,', 'JR\tNC,', 'JR\tC,'][y - 2];
      return result(prefix + addressText(target, 'relative'), target);
    }
    if (z === 1) return q ? result('ADD\tHL,' + REGISTER16[p]) : result('LD\t' + REGISTER16[p] + ',' + immediateWordText(word()));
    if (z === 2) {
      if (p < 2) return result(q ? 'LD\tA,(' + REGISTER16[p] + ')' : 'LD\t(' + REGISTER16[p] + '),A');
      const value = word(), register = p === 2 ? 'HL' : 'A', operand = '(' + addressText(value, 'memory') + ')';
      return result('LD\t' + (q ? register + ',' + operand : operand + ',' + register));
    }
    if (z === 3) return result((q ? 'DEC\t' : 'INC\t') + REGISTER16[p]);
    if (z === 4) return result('INC\t' + REGISTER8[y]);
    if (z === 5) return result('DEC\t' + REGISTER8[y]);
    if (z === 6) return result('LD\t' + REGISTER8[y] + ',' + byteText(next()));
    return result(['RLCA', 'RRCA', 'RLA', 'RRA', 'DAA', 'CPL', 'SCF', 'CCF'][y]);
  }
  if (x === 1) return result(op === 0x76 ? 'HALT' : 'LD\t' + REGISTER8[y] + ',' + REGISTER8[z]);
  if (x === 2) return result(ALU_PREFIX[y] + REGISTER8[z]);
  if (z === 0) return result('RET\t' + CONDITIONS[y]);
  if (z === 1) return q ? result(['RET', 'EXX', 'JP\t(HL)', 'LD\tSP,HL'][p]) : result('POP\t' + PUSH_POP_REGISTER16[p]);
  if (z === 2) { const value = word(); return result('JP\t' + CONDITIONS[y] + ',' + addressText(value, 'jump'), value); }
  if (z === 3) {
    if (y === 0) { const value = word(); return result('JP\t' + addressText(value, 'jump'), value); }
    if (y === 2) return result('OUT\t(' + byteText(next()) + '),A');
    if (y === 3) return result('IN\tA,(' + byteText(next()) + ')');
    return result(['EX\t(SP),HL', 'EX\tDE,HL', 'DI', 'EI'][y - 4]);
  }
  if (z === 4) { const value = word(); return result('CALL\t' + CONDITIONS[y] + ',' + addressText(value, 'call'), value); }
  if (z === 5) {
    if (!q) return result('PUSH\t' + PUSH_POP_REGISTER16[p]);
    const value = word(); return result('CALL\t' + addressText(value, 'call'), value);
  }
  if (z === 6) return result(ALU_PREFIX[y] + byteText(next()));
  return result('RST\t' + byteText(y * 8), y * 8);
}
