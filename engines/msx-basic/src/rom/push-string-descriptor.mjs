// BASIC $6654–$6676: insert a 3-byte descriptor into TEMPST.
// Calls the BASIC copy routine $2EF3 and BIOS DCOMPR; both are modeled here.
export function pushStringDescriptor(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x6654,0x6658].includes(s.pc))throw new RangeError('Unsupported descriptor entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x6654){s.de=0xf698;s.a=0xd5;}else push(s.de);
  s.hl=word(0xf678);setWord(0xf7f8,s.hl);s.a=3;write(0xf663,3);
  push(0x6667);s.a=read(0xf663);s.bc=(s.a<<8)|(s.bc&255);
  do{s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=(((s.bc>>>8)-1&255)<<8)|(s.bc&255);}while((s.bc>>>8)!==0);
  if(pop()!==0x6667)throw new Error('Copy changed return address');
  s.de=0xf69b;push(0x666b);
  const sub=(a,b)=>{const d=a-b,r=d&255;return {a:r,f:(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0)};};
  let result=sub(s.hl>>>8,s.de>>>8);if(result.a===0)result=sub(s.hl&255,s.de&255);s.a=result.a;s.f=result.f;
  if(pop()!==0x666b)throw new Error('DCOMPR changed return address');
  setWord(0xf678,s.hl);s.hl=pop();s.a=read(s.hl);
  if(s.f&0x40){s.de=16;s.pc=0x406f;}else s.pc=pop();
  return s;
}
