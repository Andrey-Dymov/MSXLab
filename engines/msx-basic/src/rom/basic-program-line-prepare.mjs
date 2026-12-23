import { getBasicCharacter } from './get-basic-character.mjs';
// $41B4–$41DD: prepare a numbered program line, advance AUTO and call search.
export function prepareBasicProgramLine(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x41b4)throw new RangeError('Unsupported program line entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  push(s.de);push(s.bc);push(0x41b7);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x41b7)throw new Error('CHRGTR changed return address');
  s.f=logical(s.a);push((s.a<<8)|s.f);s.a=read(0xf6aa);s.f=logical(s.a)|0x10;
  if(s.a!==0){const af=pop();s.a=af>>>8;s.f=(af&0xc4)|1;push((s.a<<8)|s.f);}
  setWord(0xf6b5,s.de);s.hl=word(0xf6ad);const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  let stopAuto=!!(s.f&1);
  if(!stopAuto){push(s.de);s.de=65530;push(0x41d1);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x41d1)throw new Error('DCOMPR changed return address');s.de=pop();setWord(0xf6ab,s.hl);stopAuto=!(s.f&1);}
  if(stopAuto){s.a=0;s.f=0x44;write(0xf6aa,0);}
  push(0x41de);s.pc=0x4295;return s;
}
