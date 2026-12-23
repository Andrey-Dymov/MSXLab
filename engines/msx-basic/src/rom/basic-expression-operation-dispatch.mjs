// $4D22–$4D5F: select numeric type conversion or an integer operator handler.
export function dispatchBasicNumericOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4d22)throw new RangeError('Unsupported numeric operation entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const addHL=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  s.bc=pop();s.a=s.bc&255;write(0xf664,s.a);s.a=read(0xf663);s.f=cp(s.a,s.bc>>>8);
  if(s.f&0x40){s.f=cp(s.a,2);if(!(s.f&0x40)){s.f=cp(s.a,4);if(s.f&0x40){s.pc=0x4d9d;return s;}if(!(s.f&1)){s.pc=0x4d63;return s;}}else return integer();}
  s.de=(s.a<<8)|(s.de&255);s.a=s.bc>>>8;s.f=cp(s.a,8);if(s.f&0x40){s.pc=0x4d60;return s;}
  s.a=s.de>>>8;s.f=cp(s.a,8);if(s.f&0x40){s.pc=0x4d87;return s;}
  s.a=s.bc>>>8;s.f=cp(s.a,4);if(s.f&0x40){s.pc=0x4d9a;return s;}
  s.a=s.de>>>8;s.f=cp(s.a,3);if(s.f&0x40){s.pc=0x406d;return s;}if(!(s.f&1)){s.pc=0x4da4;return s;}return integer();
  function integer(){s.hl=0x3d69;s.bc&=255;addHL(s.bc);addHL(s.bc);s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.de=pop();s.hl=word(0xf7f8);push(s.bc);s.pc=pop();return s;}
}
