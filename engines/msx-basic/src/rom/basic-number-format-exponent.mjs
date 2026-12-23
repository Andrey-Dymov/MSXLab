// BASIC $34D6–$34F6: append the signed two-digit exponent and return
// FBUFFR+1. Sign is selected from the incoming flags, as in JP P.
export function finishBasicFormatExponent(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x34d6) throw new RangeError('Expected exponent-format entry');
  const write = (p,v) => memory.write(p&0xffff,v&255);
  write(s.hl,0x45); s.hl=(s.hl+1)&0xffff;
  write(s.hl, (s.f&0x80) ? 0x2d : 0x2b);
  if (s.f&0x80) s.a=(-s.a)&255;
  let b=0x2f, diff;
  do { b=(b+1)&255; diff=s.a-10; s.a=diff&255; } while (diff>=0);
  const before=s.a, sum=before+0x3a, value=sum&255;
  s.a=value;
  s.f=(value&0xa8)|(value===0?0x40:0)|((before^0x3a^sum)&0x10)|((~(before^0x3a)&(before^value)&0x80)?4:0)|(sum>255?1:0);
  s.bc=(b<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;write(s.hl,b);s.hl=(s.hl+1)&65535;write(s.hl,s.a);s.hl=(s.hl+1)&65535;write(s.hl,0);
  [s.de,s.hl]=[s.hl,s.de];s.hl=0xf7c6;s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  return s;
}
