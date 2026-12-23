// $5405–$541B: remove program bytes and move VARTAB/ARYTAB/STREND.
export function removeBasicProgramLines(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x5405)throw new RangeError('Unsupported program removal entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  [s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf6c2);
  for(let i=0;i<maxSteps;i++){
    s.a=read(s.de);write(s.bc,s.a);s.bc=(s.bc+1)&65535;s.de=(s.de+1)&65535;push(0x540e);
    [s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x540e)throw new Error('DCOMPR changed return address');
    if(s.f&0x40){s.hl=s.bc;setWord(0xf6c2,s.hl);setWord(0xf6c4,s.hl);setWord(0xf6c6,s.hl);s.pc=pop();return s;}
  }
  throw new Error('BASIC line removal exceeded maxSteps');
}
