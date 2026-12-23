// BASIC $524D–$526C: compare a LIST line number and prepare its output.
export function stepBasicListLine(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x524d){push(s.bc);s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;push(s.bc);{const w=word(s.sp);setWord(s.sp,s.hl);s.hl=w;}[s.de,s.hl]=[s.hl,s.de];push(0x5256);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x5256)throw new Error('DCOMPR changed return address');s.bc=pop();if(s.f&1){s.pc=0x411e;return s;}{const w=word(s.sp);setWord(s.sp,s.hl);s.hl=w;}push(s.hl);push(s.bc);[s.de,s.hl]=[s.hl,s.de];setWord(0xf6b5,s.hl);push(0x5264);s.pc=0x3412;return s;}
  if(s.pc===0x5264){s.hl=pop();s.a=read(s.hl);const b=9,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&0x40){s.pc=0x526d;return s;}s.a=0x20;push(0x526d);s.pc=0x0018;return s;}
  throw new RangeError('Unsupported LIST line entry');
}
