// BASIC $564A–$566B: route an I/O operation to an expansion device.
export function dispatchBasicDeviceOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|0x10;};
  const rra=()=>{const a=s.a;s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);};
  if(s.pc===0x564a){push(s.bc);push((s.a<<8)|s.f);rra();rra();s.a&=0x3f;s.f=logic(s.a);push(0x5653);s.pc=0x7e2d;return s;}
  if(s.pc===0x5653){push((s.a<<8)|s.f);s.bc=(s.bc&0xff00)|s.a;s.hl=(s.hl&0xff00)|6;push(0x565a);s.pc=0x7e1a;return s;}
  if(s.pc===0x565a){push(s.de);s.ix=pop();s.iy=pop();let af=pop();s.a=af>>>8;s.f=af&255;s.a&=3;s.f=logic(s.a);write(0xfd99,s.a);s.bc=pop();af=pop();s.a=af>>>8;s.f=af&255;s.de=pop();s.hl=pop();s.pc=0x001c;return s;}
  throw new RangeError('Unsupported device operation entry');
}
