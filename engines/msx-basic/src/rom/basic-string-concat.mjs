// BASIC $6787–$67C6: string concatenation stages; evaluator, allocation,
// temporary-string release and byte copy remain external boundaries.
export function concatStringLength(first, second) {
  if (![first, second].every(v => Number.isInteger(v) && v >= 0 && v <= 255)) throw new RangeError('String lengths must be bytes');
  const total = first + second;
  return { length: total & 255, overflow: total > 255 };
}

export function stepBasicStringConcat(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 65535);
  const write = (address, value) => memory.write(address & 65535, value & 255);
  const word = address => read(address) | read(address + 1) << 8;
  const push = value => { s.sp = (s.sp - 1) & 65535; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 65535; write(s.sp, value); };
  const pop = () => { const value = word(s.sp); s.sp = (s.sp + 2) & 65535; return value; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  const exchangeStack = () => { const value = word(s.sp); write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = value; };
  switch (s.pc) {
    case 0x6787: push(s.bc); push(s.hl); s.hl = word(0xf7f8); exchangeStack(); call(0x4dc7,0x6790); break;
    case 0x6790: exchangeStack(); call(0x3058,0x6794); break;
    case 0x6794: {
      s.a = read(s.hl); push(s.hl); s.hl = word(0xf7f8); push(s.hl);
      const first=s.a, second=read(s.hl), result=concatStringLength(first,second);
      const v=result.length; s.a=v;
      s.f=(v&0xa8)|(v===0?0x40:0)|(((first&15)+(second&15)>15)?0x10:0)|((~(first^second)&(first^v)&0x80)?4:0)|(result.overflow?1:0);
      s.de=15; if(result.overflow)s.pc=0x406f;else call(0x6627,0x67a4); break;
    }
    case 0x67a4: s.de=pop(); call(0x67d7,0x67a8); break;
    case 0x67a8: exchangeStack(); call(0x67d6,0x67ac); break;
    case 0x67ac: push(s.hl);s.hl=word(0xf699);[s.de,s.hl]=[s.hl,s.de];call(0x67bf,0x67b4);break;
    case 0x67b4: call(0x67bf,0x67b7); break;
    case 0x67b7: s.hl=0x4c73;exchangeStack();push(s.hl);s.pc=0x6654;break;
    case 0x67bf: s.hl=pop();exchangeStack();s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl&0xff00)|s.a;s.pc=0x67c7;break;
    default: throw new RangeError('Unsupported BASIC string concatenation entry');
  }
  return s;
}
