import { getBasicCharacter } from './get-basic-character.mjs';
// $4253–$4278: rebuild links between tokenized program lines.
export function relinkBasicProgramLines(memory, registers, { onCharacterHook, maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x4253,0x4257].includes(s.pc))throw new RangeError('Unsupported program relink entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4253){s.hl=word(0xf676);[s.de,s.hl]=[s.hl,s.de];}
  let phase='line';
  for(let i=0;i<maxSteps;i++){
    if(phase==='line'){
      s.hl=s.de;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.a|=read(s.hl);s.f=logical(s.a);
      if(s.a===0){s.pc=pop();return s;}s.hl=(s.hl+2)&65535;phase='next';continue;
    }
    if(phase==='next'){s.hl=(s.hl+1)&65535;s.a=read(s.hl);}
    s.f=logical(s.a);
    if(s.a===0){s.hl=(s.hl+1)&65535;[s.de,s.hl]=[s.hl,s.de];write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);phase='line';continue;}
    s.f=cp(s.a,0x20);if(!(s.f&1)){phase='next';continue;}
    s.f=cp(s.a,0x0b);if(s.f&1){phase='next';continue;}
    push(0x426f);Object.assign(s,getBasicCharacter(memory,s,{onCharacterHook}));if(s.pc!==0x426f)throw new Error('CHRGTB changed return address');
    push(0x4270);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x4270)throw new Error('CHRGTR changed return address');phase='current';
  }
  throw new Error('BASIC line relink exceeded maxSteps');
}
