// $4295–$42B1: find the first BASIC program line at or after DE.
export function findBasicProgramLine(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x4295,0x4298].includes(s.pc))throw new RangeError('Unsupported line search entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const ccf=()=>{const carry=s.f&1;s.f=(s.f&0xc4)|(s.a&0x28)|(carry?0x10:1);};
  if(s.pc===0x4295)s.hl=word(0xf676);
  for(let i=0;i<maxSteps;i++){
    s.bc=s.hl;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.a|=read(s.hl);s.f=logical(s.a);s.hl=(s.hl-1)&65535;
    if(s.a===0){s.pc=pop();return s;}
    s.hl=(s.hl+2)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;
    push(0x42a6);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x42a6)throw new Error('DCOMPR changed return address');
    s.hl=s.bc;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;
    ccf();if(s.f&0x40){s.pc=pop();return s;}ccf();if(!(s.f&1)){s.pc=pop();return s;}
  }
  throw new Error('BASIC line search exceeded maxSteps');
}
