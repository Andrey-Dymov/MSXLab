// BASIC $5229–$524C: start LIST/LLIST and select the next program line.
export function beginBasicList(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x5229){s.a=1;write(0xf416,s.a);s.pc=0x522e;}
  if(s.pc===0x522e){push(0x5231);s.pc=0xff89;return s;}
  if(s.pc===0x5231){s.bc=pop();push(0x5235);s.pc=0x4279;return s;}
  if(s.pc===0x5235){push(s.bc);s.pc=0x5236;}
  if(s.pc===0x5236){s.hl=0xffff;write(0xf41c,255);write(0xf41d,255);s.hl=pop();s.de=pop();s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;s.a=(s.bc>>>8)|(s.bc&255);s.f=logic(s.a);if(!s.a){s.pc=0x411f;return s;}push(0x524a);s.pc=0x014a;return s;}
  if(s.pc===0x524a){if(s.f&0x40){push(0x524d);s.pc=0x00ba;return s;}s.pc=0x524d;return s;}
  throw new RangeError('Unsupported LIST start entry');
}
