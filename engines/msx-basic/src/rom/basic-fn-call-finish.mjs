import { getValueType } from './value-type.mjs';
// BASIC $513F–$5179: validate FN result and restore its call frame.
export function finishBasicFnCall(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x513f){s.hl=(s.hl-1)&65535;push(0x5141);s.pc=0x0010;return s;}
  if(s.pc===0x5141){if(!(s.f&0x40)){s.pc=0x4055;return s;}push(0x5145);Object.assign(s,getValueType(memory));if(pop()!==0x5145)throw new Error('GETYPR changed return address');if(!(s.f&0x40)){s.pc=0x5156;return s;}s.de=0xf698;s.hl=word(0xf7f8);push(0x514e);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x514e)throw new Error('DCOMPR changed return address');if(s.f&1){s.pc=0x5156;return s;}push(0x5153);s.pc=0x6611;return s;}
  if(s.pc===0x5153){push(0x5156);s.pc=0x6658;return s;}
  if(s.pc===0x5156){s.hl=word(0xf6e4);s.de=s.hl;s.hl=(s.hl+2)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.bc=(s.bc+4)&65535;s.hl=0xf6e4;push(0x516a);s.pc=0x518e;return s;}
  if(s.pc===0x516a){[s.de,s.hl]=[s.hl,s.de];s.sp=s.hl;s.hl=(word(0xf7ba)-1)&65535;setWord(0xf7ba,s.hl);s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);write(0xf7b7,s.a);s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x517a;return s;}
  throw new RangeError('Unsupported FN call finish entry');
}
