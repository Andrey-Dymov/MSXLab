// BASIC $5069–$509F, $50A1–$50A5, $50A7–$50A8: prepare FN arguments.
export function stepBasicFnArguments(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x5069){s.a=0x80;write(0xf6a5,s.a);push(0x5071);s.pc=0x5ea4;return s;}
  if(s.pc===0x5071){[s.de,s.hl]=[s.hl,s.de];{const w=word(s.sp);setWord(s.sp,s.hl);s.hl=w;}s.a=read(0xf663);push((s.a<<8)|s.f);push(s.de);push(0x507b);s.pc=0x4c64;return s;}
  if(s.pc===0x507b){setWord(0xf6bc,s.hl);s.hl=pop();setWord(0xf69d,s.hl);{const af=pop();s.a=af>>>8;s.f=af&255;}push(0x5086);s.pc=0x517a;return s;}
  if(s.pc===0x5086){s.bc=(s.bc&0xff00)|4;push(0x508b);s.pc=0x625e;return s;}
  if(s.pc===0x508b){const a=0xfff8,b=s.sp,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&4095)+(b&4095)>4095)?0x10:0)|(d>65535?1:0);s.sp=s.hl;push(0x5093);s.pc=0x2f10;return s;}
  if(s.pc===0x5093){s.a=read(0xf663);push((s.a<<8)|s.f);s.hl=word(0xf6bc);s.a=read(s.hl);const b=0x29,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&0x40){s.pc=0x50ad;return s;}push(0x50a0);s.pc=0x0008;return s;}
  if(s.pc===0x50a1){push(s.hl);s.hl=word(0xf69d);push(0x50a6);s.pc=0x0008;return s;}
  if(s.pc===0x50a7){s.pc=0x5069;return s;}
  throw new RangeError('Unsupported FN argument entry');
}
