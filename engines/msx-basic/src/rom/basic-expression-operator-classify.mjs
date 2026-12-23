// $4C73–$4C92: finish a factor and classify the next expression operator.
export function classifyBasicExpressionOperator(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x4c73,0x4c76].includes(s.pc))throw new RangeError('Unsupported expression operator entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x4c73)setWord(0xf6bc,s.hl);s.hl=word(0xf6bc);s.bc=pop();s.a=read(s.hl);setWord(0xf69d,s.hl);s.f=cp(s.a,0xee);
  if(s.f&1){s.pc=pop();return s;}s.f=cp(s.a,0xf1);if(s.f&1){s.pc=0x4ce4;return s;}
  [s.a,s.f]=sub(s.a,0xf1);s.de=(s.de&0xff00)|s.a;if(s.a!==0){s.pc=0x4c93;return s;}
  s.a=read(0xf663);s.f=cp(s.a,3);s.a=s.de&255;s.pc=(s.f&0x40)?0x6787:0x4c93;return s;
}
