// BASIC $52CE–$52FA: LIST's REM/apostrophe handling.
export function decodeBasicListComment(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 65535], ['sp', 65535], ['hl', 65535], ['bc', 65535], ['de', 65535], ['a', 255], ['f', 255]])
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  const read = p => memory.read(p & 65535);
  const push = v => { s.sp = (s.sp - 1) & 65535; memory.write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 65535; memory.write(s.sp, v & 255); };
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 65535; return v; };
  const cp = b => { const d = s.a - b, v = d & 255; s.f = (v & 0x80) | (b & 0x28) | (v === 0 ? 0x40 : 0) | ((s.a ^ b ^ d) & 0x10) | (((s.a ^ b) & (s.a ^ v) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0); };
  if (s.pc === 0x52ce) {
    s.a = read(s.hl); cp(0xe6); push(s.hl); push(s.bc); s.hl = 0x52f5; push(s.hl);
    let matches = !!(s.f & 0x40);
    for (const c of [0x4d, 0x45, 0x52, 0x3a]) {
      if (!matches) break;
      s.bc = (s.bc - 1) & 65535; s.a = read(s.bc); cp(c); matches = !!(s.f & 0x40);
    }
    if (matches) {
      pop(); const af = pop(); s.a = af >>> 8; s.f = af & 255; s.hl = pop();
      for (let i = 0; i < 4; i++) { const old = s.de >>> 8, v = (old + 1) & 255; s.de = (v << 8) | (s.de & 255); s.f = (s.f & 1) | (v & 0xa8) | (v === 0 ? 0x40 : 0) | ((old & 15) === 15 ? 0x10 : 0) | (old === 0x7f ? 4 : 0); }
      s.pc = 0x531a; return s;
    }
    if (pop() !== 0x52f5) throw new Error('LIST comment return changed');
    s.pc = 0x52f5;
  }
  if (s.pc === 0x52f5) { s.bc = pop(); s.hl = pop(); s.a = read(s.hl); s.pc = 0x52f8; }
  if (s.pc === 0x52f8) { s.pc = 0x528f; return s; }
  throw new RangeError('Unsupported LIST comment entry');
}
