import { getBasicCharacter } from './get-basic-character.mjs';

// $485B: skip statement (DATA), $485D: skip line (REM/ELSE),
// $4861: caller supplies delimiters in C (outside) and B (inside quotes).
// H_CHRG and numeric-token handling are delegated to $4666.
export function skipBasicStatement(memory, registers, { entry = 0x485b, onCharacterHook, maxSteps = 65536 } = {}) {
  if (![0x485b, 0x485d, 0x4861].includes(entry)) throw new RangeError('Unsupported entry');
  if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError('maxSteps must be positive');
  const s = { ...registers };
  if (entry === 0x485b) s.bc = 0x003a;
  if (entry === 0x485d) s.bc = 0;
  let b = s.bc >>> 8, c = s.bc & 255;
  const swap = () => { [b, c] = [c, b]; s.bc = (b << 8) | c; };
  const parity = v => { v ^= v >>> 4; v ^= v >>> 2; v ^= v >>> 1; return !(v & 1); };
  const orFlags = v => (v & 0xa8) | (v === 0 ? 0x40 : 0) | (parity(v) ? 4 : 0);
  const cpFlags = (a, v) => { const d = a - v; return (d & 0x80) | (v & 0x28) | (d === 0 ? 0x40 : 0) | (((a ^ v ^ d) & 0x10) ? 0x10 : 0) | (((a ^ v) & (a ^ d) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0); };
  swap();
  s.hl = (s.hl - 1) & 0xffff;
  let finished = false;
  for (let steps = 0; steps < maxSteps; steps++) {
    s.sp = (s.sp - 2) & 0xffff;
    memory.write(s.sp, 0x66); memory.write((s.sp + 1) & 0xffff, 0x48);
    Object.assign(s, getBasicCharacter(memory, s, { advance: true, onCharacterHook, maxSteps }));
    if (s.pc !== 0x4866) throw new Error('CHRGTR changed its return address');
    delete s.pc;
    s.f = orFlags(s.a);
    if (!s.a) { finished = true; break; }
    s.f = cpFlags(s.a, b);
    if (s.a === b) { finished = true; break; }
    s.hl = (s.hl + 1) & 0xffff;
    if (s.a === 0x22) swap();
    else if (s.a === 0xff) continue;
    else if (s.a === 0x8b) s.de = (((((s.de >>> 8) + (b !== 0 ? 1 : 0)) & 255) << 8) | (s.de & 255));
    s.hl = (s.hl - 1) & 0xffff;
  }
  if (!finished) throw new Error('BASIC statement scan exceeded maxSteps');
  s.pc = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
  s.sp = (s.sp + 2) & 0xffff;
  return s;
}
