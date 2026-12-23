// INPUT retry, BASIC $4B4D–$4B6B; hook, output and channel redirection are external.
export function shouldRetryInput(inputFlag) {
  return inputFlag === 0;
}

export function stepBasicInputRetry(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255); };
  const pop = () => { const result = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return result; };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const orA = () => { let p = s.a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; s.f = (s.a & 0xa8) | (s.a === 0 ? 0x40 : 0) | (!(p & 1) ? 4 : 0); };
  switch (s.pc) {
    case 0x4b4d: call(0xff61, 0x4b50); break;
    case 0x4b50: s.a = read(0xf6a6); // fall through
    case 0x4b53: orA(); if (!shouldRetryInput(s.a)) { s.pc = 0x404f; break; } s.bc = pop(); s.hl = 0x4b3a; call(0x6678, 0x4b5e); break;
    case 0x4b5e: s.hl = read(0xf6af) | (read(0xf6b0) << 8); s.pc = pop(); break;
    case 0x4b62: call(0x6d55, 0x4b65); break;
    case 0x4b65: push(s.hl); s.hl = 0xf55d; s.pc = 0x4b9b; break;
    default: throw new RangeError('Unsupported BASIC INPUT retry entry');
  }
  return s;
}
