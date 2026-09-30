import { decodeBase, hexLiteral } from './base.mjs';
import { decodeCBOpcode } from './cb-ed.mjs';

// DUAD's table at $9603 is deliberately narrower than a modern Z80 decoder.
export const INDEXED_OPCODES = Object.freeze([
  0x09, 0x19, 0x21, 0x22, 0x23, 0x29, 0x2a, 0x2b, 0x34, 0x35, 0x39,
  0x46, 0x4e, 0x56, 0x5e, 0x66, 0x6e, 0x70, 0x71, 0x72, 0x73, 0x74,
  0x75, 0x77, 0x7e, 0x86, 0x8e, 0x96, 0x9e, 0xa6, 0xae, 0xb6, 0xbe,
  0xe1, 0xe3, 0xe5, 0xf9,
]);
const indexedOpcodes = new Set(INDEXED_OPCODES);
const byteLiteral = (value, ctx) => ctx.formatByte ? ctx.formatByte(value & 255) : hexLiteral(value & 255, 2);
const displacementLiteral = value => {
  value &= 255;
  const negative = value >= 128;
  return (negative ? '-' : '+') + hexLiteral(negative ? 256 - value : value, 2);
};
const unsupported = (prefix, ctx) => ({ text: 'DEFB\t' + byteLiteral(prefix, ctx), length: 1, supported: false });

/**
 * Prefix DD/FD is already consumed. ctx.read() supplies subsequent bytes.
 * As in DUAD, unsupported instructions return length 1 even after speculative
 * reads. The outer decoder must advance by result.length rather than read count.
 */
export function decodeIndexed(prefix, ctx) {
  if (prefix !== 0xdd && prefix !== 0xfd) throw new RangeError('Expected DD or FD prefix');
  const register = prefix === 0xdd ? 'IX' : 'IY';
  const opcode = ctx.read() & 255;
  if (opcode === 0x36) {
    const displacement = ctx.read() & 255;
    const immediate = ctx.read() & 255;
    return { text: `LD\t(${register}${displacementLiteral(displacement)}),${byteLiteral(immediate, ctx)}`, length: 4, supported: true };
  }
  if (opcode === 0xcb) {
    const displacement = ctx.read() & 255;
    const operation = ctx.read() & 255;
    // DUAD accepts only the documented memory form and rejects SLL (36).
    if ((operation & 7) !== 6 || operation === 0x36) return unsupported(prefix, ctx);
    const result = decodeCBOpcode(operation, ctx);
    return { ...result, text: result.text.replace('(HL)', `(${register}${displacementLiteral(displacement)})`), length: 4, originalCursor: 0x20, quirks: ['indexed-cb-output-buffer-overflow'] };
  }
  if (!indexedOpcodes.has(opcode)) return unsupported(prefix, ctx);
  const result = decodeBase(opcode, ctx);
  if (result.text.includes('(HL)')) {
    const displacement = ctx.read() & 255;
    return { ...result, text: result.text.replace('(HL)', `(${register}${displacementLiteral(displacement)})`), length: result.length + 2 };
  }
  return { ...result, text: result.text.replace('HL', register), length: result.length + 1 };
}
