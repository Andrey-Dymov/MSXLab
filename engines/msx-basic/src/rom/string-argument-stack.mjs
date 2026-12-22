// BASIC ROM $68E6: POP BC; POP DE; PUSH BC; LD B,E; RET.
export function extractStringArgument(memory, sp, flags) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff || !Number.isInteger(flags) || flags < 0 || flags > 0xff) {
    throw new RangeError('SP must be a word and F must be a byte');
  }
  const at = address => address & 0xffff;
  const word = address => memory.read(at(address)) | (memory.read(at(address + 1)) << 8);
  const bc = word(sp);
  const de = word(sp + 2);
  memory.write(at(sp + 3), bc >>> 8);
  memory.write(at(sp + 2), bc & 0xff);
  const pc = word(sp + 2);
  return { bc: ((de & 0xff) << 8) | (bc & 0xff), de, pc, sp: at(sp + 4), f: flags };
}
