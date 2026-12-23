// PAL BASIC ROM $7F93–$7F98 is copied to MAXUPD/MINUPD ($F3EC/$F3EF).
// LINE patches the two-byte operands in RAM, so read them on every invocation.
// This models JP nn only; replacing the opcode itself requires a CPU interpreter.
export function executeBasicGraphicsVector(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0xf3ec && s.pc !== 0xf3ef) throw new RangeError('Expected MAXUPD or MINUPD RAM entry');
  if (memory.read(s.pc) !== 0xc3) throw new Error('Graphics vector opcode was replaced');
  s.pc = memory.read((s.pc + 1) & 0xffff) | (memory.read((s.pc + 2) & 0xffff) << 8);
  return s;
}
