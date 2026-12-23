// BASIC $526D–$5283: decode a program line and emit its text.
export function stepBasicListOutput(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x526d){push(0x5270);s.pc=0x5284;return s;}
  if(s.pc===0x5270){s.hl=0xf55e;push(0x5276);s.pc=0x527b;return s;}
  if(s.pc===0x5276){push(0x5279);s.pc=0x7328;return s;}
  if(s.pc===0x5279){s.pc=0x5236;return s;}
  if(s.pc===0x5281){s.hl=(s.hl+1)&65535;s.pc=0x527b;}
  if(s.pc===0x527b){s.a=read(s.hl);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);if(!s.a){s.pc=pop();return s;}push(0x5281);s.pc=0x7367;return s;}
  throw new RangeError('Unsupported LIST output entry');
}
