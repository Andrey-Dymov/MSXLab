// BASIC $324E–$3256, $325C–$3264, $3280–$3292 and $3042–$3052.
// Prepare the DAC and ARG as double-width values for the ROM arithmetic core.
export function prepareBasicSingleBinary(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=(p,v)=>{write(p,v);write(p+1,v>>>8);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x324e||s.pc===0x325c){const entry=s.pc;push(entry+3);s.pc=0x3280;setupArg();if(s.pc!==entry+3)throw new Error('ARG return changed');push(entry+6);s.pc=0x3042;setupDac();if(s.pc!==entry+6)throw new Error('DAC return changed');s.pc=entry===0x324e?0x269a:0x27e6;return s;}
  if(s.pc===0x3265||s.pc===0x3267){
    if(s.pc===0x3265){s.bc=pop();s.de=pop();}
    s.hl=read(0xf7f8)|(read(0xf7f9)<<8);[s.de,s.hl]=[s.hl,s.de];word(0xf7f8,s.hl);
    push(s.bc);s.hl=read(0xf7f6)|(read(0xf7f7)<<8);
    {const value=read(s.sp)|(read(s.sp+1)<<8);word(s.sp,s.hl);s.hl=value;}
    word(0xf7f6,s.hl);s.bc=pop();
    push(0x327a);s.pc=0x3280;setupArg();if(s.pc!==0x327a)return s;
    push(0x327d);s.pc=0x3042;setupDac();if(s.pc!==0x327d)return s;
    s.pc=0x289f;return s;
  }
  if(s.pc===0x3280){setupArg();return s;}
  if(s.pc===0x3042||s.pc===0x304f){setupDac();return s;}
  throw new RangeError('Unsupported single binary setup entry');
  function setupArg(){[s.de,s.hl]=[s.hl,s.de];word(0xf849,s.hl);s.hl=s.bc;word(0xf847,s.hl);s.hl=0;word(0xf84b,0);word(0xf84d,0);s.pc=pop();}
  function setupDac(){if(s.pc===0x3042){s.hl=0;word(0xf7fa,0);word(0xf7fc,0);s.a=0;write(0xf7fe,0);}s.a=8;write(0xf663,8);s.pc=pop();}
}
