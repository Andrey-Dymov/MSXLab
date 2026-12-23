// BASIC $561D–$5649: call a device handler and validate its device code.
export function stepBasicDeviceHandler(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=()=>{const a=s.a,d=a+a;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^a^d)&0x10)|((~(a^a)&(a^s.a)&0x80)?4:0)|(d>255?1:0);};
  if(s.pc===0x561d){push(s.bc);push(s.de);push(0x5622);s.pc=0x7e2a;return s;}
  if(s.pc===0x5622){push((s.a<<8)|s.f);s.bc=(s.bc&0xff00)|s.a;s.hl=(s.hl&0xff00)|6;push(0x5629);s.pc=0x7e1a;return s;}
  if(s.pc===0x5629){push(s.de);s.ix=pop();s.iy=pop();s.a=255;push(0x5633);s.pc=0x001c;return s;}
  if(s.pc===0x5633){s.de=pop();s.bc=pop();if(s.f&1){s.pc=0x5617;return s;}s.bc=(s.bc&0xff00)|s.a;const b=s.bc>>>8,d=64-b;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((64^b^d)&0x10)|(((64^b)&(64^s.a)&0x80)?4:0)|2|(d<0?1:0);add();add();s.a|=s.bc&255;s.f=logic(s.a);cp(9);if(s.f&1){s.pc=0x6e6b;return s;}cp(0xfc);if(!(s.f&1)){s.pc=0x6e6b;return s;}s.hl=pop();s.de=pop();s.f=logic(s.a,0x10);s.pc=pop();return s;}
  throw new RangeError('Unsupported device handler entry');
}
