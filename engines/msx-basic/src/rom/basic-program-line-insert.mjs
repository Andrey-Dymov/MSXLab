// $4218–$4236: write a line header and copy tokenized text from KBUF.
export function insertBasicProgramLine(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4218)throw new RangeError('Unsupported program insertion entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  s.hl=pop();setWord(0xf6c2,s.hl);[s.de,s.hl]=[s.hl,s.de];write(s.hl,s.hl>>>8);s.bc=pop();s.de=pop();push(s.hl);
  s.hl=(s.hl+2)&65535;write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=(s.hl+1)&65535;s.de=0xf41f;s.bc=(s.bc-4)&65535;
  for(let i=0;i<maxSteps;i++){
    s.a=read(s.de);write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;s.bc=(s.bc-1)&65535;s.a=(s.bc&255)|(s.bc>>>8);s.f=logical(s.a);
    if(s.a===0){s.pc=0x4237;return s;}
  }
  throw new Error('BASIC line insertion exceeded maxSteps');
}
