// BASIC $4F63–$4F77: evaluate NOT and complement its integer operand.
export function stepBasicLogicalNot(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const cpl=()=>{s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;};
  if(s.pc===0x4f63){s.de=0x5a00|(s.de&255);push(0x4f68);s.pc=0x4c67;return s;}
  if(s.pc===0x4f68){push(0x4f6b);s.pc=0x2f8a;return s;}
  if(s.pc===0x4f6b){s.a=s.hl&255;cpl();s.hl=(s.hl&0xff00)|s.a;s.a=s.hl>>>8;cpl();s.hl=(s.a<<8)|(s.hl&255);write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.bc=pop();s.pc=0x4f75;}
  if(s.pc===0x4f75){s.pc=0x4c76;return s;}
  throw new RangeError('Unsupported logical NOT entry');
}
