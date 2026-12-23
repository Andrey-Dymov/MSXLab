// BASIC $7E1A–$7E29: read an expansion word through BIOS RDSLT.
export function readBasicExpansionSlot(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x7e1a){push(0x7e1d);s.pc=0x7e1e;}
  if(s.pc===0x7e1d){s.de=(s.de&0xff00)|(s.de>>>8);s.pc=0x7e1e;}
  if(s.pc===0x7e1e){s.a=s.bc&255;push(s.bc);push(s.de);push(0x7e24);s.pc=0x000c;return s;}
  if(s.pc===0x7e24){s.de=pop();s.bc=pop();s.de=(s.a<<8)|(s.de&255);s.a|=s.de&255;let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);s.hl=(s.hl+1)&65535;s.pc=pop();return s;}
  throw new RangeError('Unsupported expansion slot read entry');
}
