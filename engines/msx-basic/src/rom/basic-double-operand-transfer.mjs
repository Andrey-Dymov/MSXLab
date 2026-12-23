// BASIC $4D87–$4D99: preserve the first operand and choose double setup.
export function transferBasicDoubleOperand(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x4d87){s.a=s.bc>>>8;push((s.a<<8)|s.f);push(0x4d8c);s.pc=0x2f0d;return s;}
  if(s.pc!==0x4d8c)throw new RangeError('Unsupported double operand transfer entry');
  {const af=pop();s.a=af>>>8;s.f=af&255;}write(0xf663,s.a);
  const b=4,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);
  if(s.f&0x40){s.pc=0x4d6e;return s;}s.hl=pop();write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.pc=0x4d73;return s;
}
