// BASIC $66B6–$66E0: initialize garbage collection and select whether to
// scan a temporary string descriptor or continue to scalar variables.
export function beginBasicStringGarbageCollection(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x66b6){s.hl=word(0xf672);s.pc=0x66b9;}
  if(s.pc===0x66b9){setword(0xf69b,s.hl);s.hl=0;push(s.hl);s.hl=word(0xf6c6);push(s.hl);s.hl=0xf67a;s.pc=0x66c7;}
  if(s.pc!==0x66c7)throw new RangeError('Unsupported string GC entry');
  s.de=word(0xf678);push(0x66cc);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x66cc)throw new Error('DCOMPR changed return address');s.bc=0x66c7;if(!(s.f&0x40)){s.pc=0x6742;return s;}
  s.hl=0xf74c;setword(0xf7b8,s.hl);s.hl=word(0xf6c4);setword(0xf7b5,s.hl);s.hl=word(0xf6c2);s.pc=0x66e1;return s;
}
