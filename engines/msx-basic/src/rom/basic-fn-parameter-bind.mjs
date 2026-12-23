// BASIC $50A9–$50E8: install one saved FN parameter.
export function bindBasicFnParameter(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const addHL=v=>{const a=s.hl,d=a+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&4095)+(v&4095)>4095)?0x10:0)|(d>65535?1:0);};
  if(s.pc===0x50a9){const af=pop();s.a=af>>>8;s.f=af&255;write(0xf74e,s.a);s.pc=0x50ad;}
  if(s.pc===0x50ad){const af=pop();s.a=af>>>8;s.f=af&255;s.f=logic(s.a);if(!s.a){s.pc=0x50e9;return s;}write(0xf663,s.a);s.hl=0;addHL(s.sp);push(0x50bb);s.pc=0x2f08;return s;}
  if(s.pc===0x50bb){s.hl=8;addHL(s.sp);s.sp=s.hl;s.de=pop();s.hl=(s.hl&0xff00)|3;s.de=(s.de-3)&65535;s.a=read(0xf663);[s.a,s.f]=add(s.a,s.hl&255);s.bc=(s.a<<8)|(s.bc&255);s.a=read(0xf74e);s.bc=(s.bc&0xff00)|s.a;[s.a,s.f]=add(s.a,s.bc>>>8);cp(0x64);if(!(s.f&1)){s.pc=0x475a;return s;}push((s.a<<8)|s.f);s.a=s.hl&255;s.bc&=255;s.hl=0xf750;addHL(s.bc);s.bc=(s.bc&0xff00)|s.a;push(0x50e1);s.pc=0x518e;return s;}
  if(s.pc===0x50e1){s.bc=0x50a9;push(s.bc);push(s.bc);s.pc=0x489e;return s;}
  throw new RangeError('Unsupported FN parameter bind entry');
}
