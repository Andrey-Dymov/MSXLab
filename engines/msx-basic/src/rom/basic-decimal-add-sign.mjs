// BASIC $26D3–$26E5, $26F7–$26F9: choose addition or subtraction.
export function selectBasicDecimalAddition(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x26d3){s.hl=0xf847;s.a=read(0xf7f6)^read(s.hl);s.f=logic(s.a);if(s.f&0x80){s.pc=0x26f7;}else{s.a=read(0xf84f);write(0xf7fe,s.a);push(0x26e6);s.pc=0x2759;return s;}}
  if(s.pc===0x26f7){push(0x26fa);s.pc=0x276b;return s;}
  throw new RangeError('Unsupported decimal sign entry');
}
