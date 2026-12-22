// MSX BASIC 1.0 $2EC1 (MOVFR): write DE:BC into DAC, with low word first.
export function writeDacFromRegisters(memory, { bc, de, hl, f }) {
  memory.write(0xf7f6, bc & 0xff);
  memory.write(0xf7f7, bc >>> 8);
  memory.write(0xf7f8, de & 0xff);
  memory.write(0xf7f9, de >>> 8);
  return { bc, de: bc, hl, f };
}

// MSX BASIC 1.0 $2ECC (MOVRF): read DAC into DE:BC and leave HL = BC.
export function readDacToRegisters(memory, { f }) {
  const bc = memory.read(0xf7f6) | (memory.read(0xf7f7) << 8);
  const de = memory.read(0xf7f8) | (memory.read(0xf7f9) << 8);
  return { bc, de, hl: bc, f };
}
