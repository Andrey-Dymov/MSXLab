// BASIC $50E9–$513E: prepare an FN call frame and begin its expression.
export function stepBasicFnCallFrame(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const addHL=v=>{const a=s.hl,d=a+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&4095)+(v&4095)>4095)?0x10:0)|(d>65535?1:0);};
  if(s.pc===0x50e9){s.hl=word(0xf6bc);push(0x50ed);s.pc=0x0010;return s;}
  if(s.pc===0x50ed){push(s.hl);s.hl=word(0xf69d);push(0x50f2);s.pc=0x0008;return s;}
  if(s.pc===0x50f3){s.a=0xd5;s.pc=0x50f5;}
  if(s.pc===0x50f4){push(s.de);s.pc=0x50f5;}
  if(s.pc===0x50f5){setWord(0xf69d,s.hl);s.a=read(0xf6e6);[s.a,s.f]=add(s.a,4);push((s.a<<8)|s.f);{const a=s.a;s.a=(a>>>1)|((a&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);}s.bc=(s.bc&0xff00)|s.a;push(0x5103);s.pc=0x625e;return s;}
  if(s.pc===0x5103){const af=pop();s.a=af>>>8;s.f=af&255;s.bc=(s.bc&0xff00)|s.a;s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;{const a=s.a;s.a=(a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);}s.hl=0xff00|s.a;addHL(s.sp);s.sp=s.hl;push(s.hl);s.de=0xf6e4;push(0x5113);s.pc=0x518e;return s;}
  if(s.pc===0x5113){s.hl=pop();setWord(0xf6e4,s.hl);s.hl=word(0xf74e);setWord(0xf6e6,s.hl);s.bc=s.hl;s.hl=0xf6e8;s.de=0xf750;push(0x5128);s.pc=0x518e;return s;}
  if(s.pc===0x5128){s.hl=(s.a<<8)|s.a;setWord(0xf74e,s.hl);s.hl=(word(0xf7ba)+1)&65535;setWord(0xf7ba,s.hl);s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);write(0xf7b7,s.a);s.hl=word(0xf69d);push(0x513f);s.pc=0x4c5f;return s;}
  throw new RangeError('Unsupported FN call frame entry');
}
