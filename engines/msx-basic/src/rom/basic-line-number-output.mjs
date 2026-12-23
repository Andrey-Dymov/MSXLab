// BASIC $340A–$3424 and $6677: prepare a line number for output.
export function beginBasicLineNumberOutput(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x340a){push(s.hl);s.hl=0x3fd2;push(0x3411);s.pc=0x6678;return s;}
  if(s.pc===0x3411){s.hl=pop();s.pc=0x3412;}
  if(s.pc===0x3412){s.bc=0x6677;push(s.bc);push(0x3419);s.pc=0x2f99;return s;}
  if(s.pc===0x3419){s.a=0;write(0xf69d,0);s.hl=0xf7c6;write(s.hl,0x20);s.a|=read(s.hl);s.f=0x20;s.pc=0x3441;return s;}
  if(s.pc===0x6677){s.hl=(s.hl+1)&65535;s.pc=0x6678;return s;}
  throw new RangeError('Unsupported line number output entry');
}
