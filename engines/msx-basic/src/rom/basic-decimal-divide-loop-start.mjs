// BASIC $28F4–$2909: initialize quotient-digit trial and save operands.
// Stop before the packed-BCD subtraction loop at $290A.
export function beginBasicDecimalDivideLoop(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x28f4){s.bc=0x0f00|(s.bc&255);s.pc=0x28f6;}
  if(s.pc===0x28f6){push(s.hl);push(s.bc);s.hl=word(0xf7f2);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f0);s.a=read(0xf7f4);s.bc=(s.bc&0xff00)|0xff;s.pc=0x2904;}
  if(s.pc===0x2904){const c=((s.bc&255)+1)&255;s.bc=(s.bc&0xff00)|c;s.bc=(s.a<<8)|(s.bc&255);push(s.hl);push(s.de);s.a=0;s.f=0x44;[s.de,s.hl]=[s.hl,s.de];s.pc=0x290a;return s;}
  throw new RangeError('Unsupported decimal divide loop entry');
}
