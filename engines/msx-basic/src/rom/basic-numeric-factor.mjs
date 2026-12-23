import { dispatchNumericConstant } from './numeric-constant-dispatch.mjs';
import { getBasicCharacter } from './get-basic-character.mjs';
// $46B8–$46BF: resolve a numeric token into DAC and restore the BASIC pointer.
// Line-number conversion $3236 is resumed at $46BB after the external call.
export function resolveBasicNumericFactor(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x46b8&&s.pc!==0x46bb)throw new RangeError('Unsupported numeric factor entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x46bb){s.hl=word(0xf666);return getBasicCharacter(memory,s,{onCharacterHook});}
  push(0x46bb);s.pc=0x46e8;Object.assign(s,dispatchNumericConstant(memory,s));if(s.pc!==0x2f08)return s;
  s.de=0x2ef2;push(s.de);s.de=0xf7f6;s.a=read(0xf663);s.f=cp(s.a,4);if(s.f&1)s.de=0xf7f8;
  if(pop()!==0x2ef2)throw new Error('Numeric copy changed return address');[s.de,s.hl]=[s.hl,s.de];s.a=read(0xf663);s.bc=(s.a<<8)|(s.bc&255);
  let b=s.a;do{s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;b=(b-1)&255;s.bc=(b<<8)|(s.bc&255);}while(b!==0);
  if(pop()!==0x46bb)throw new Error('Numeric factor changed return address');s.hl=word(0xf666);return getBasicCharacter(memory,s,{onCharacterHook});
}
