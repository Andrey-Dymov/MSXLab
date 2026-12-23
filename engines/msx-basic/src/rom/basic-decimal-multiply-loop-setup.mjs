// BASIC $282E–$2849: begin multiply loop and invoke BCD helper routines.
export function stepBasicDecimalMultiplyLoopSetup(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x282e){push(0x2831);s.pc=0x288a;return s;}
  if(s.pc===0x2831){push(s.hl);s.bc=8;[s.de,s.hl]=[s.hl,s.de];let value;
    do{value=read(s.hl);write(s.de,value);s.hl=(s.hl-1)&65535;s.de=(s.de-1)&65535;s.bc=(s.bc-1)&65535;}while(s.bc);
    const sum=(s.a+value)&255;s.f=(s.f&0xc1)|(sum&8)|((sum&2)<<4);
    [s.de,s.hl]=[s.hl,s.de];s.hl=0xf83d;s.bc=0x0800;push(0x2841);s.pc=0x2761;return s;}
  if(s.pc===0x2841){s.de=pop();push(0x2845);s.pc=0x288a;return s;}
  if(s.pc===0x2845){s.bc=(s.bc&0xff00)|7;s.de=0xf84e;s.pc=0x284a;return s;}
  throw new RangeError('Unsupported decimal multiply loop setup entry');
}
