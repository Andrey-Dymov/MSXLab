import { getBasicCharacter } from './get-basic-character.mjs';
import { isUppercaseAscii } from './is-uppercase.mjs';
// $4DC7–$4DDB: fetch and classify the first expression factor.
export function beginBasicExpressionFactor(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4dc7)throw new RangeError('Unsupported expression factor entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  push(0x4dc8);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x4dc8)throw new Error('CHRGTR changed return address');
  if(s.f&0x40){s.pc=0x406a;return s;}if(s.f&1){s.pc=0x3299;return s;}
  push(0x4dd1);Object.assign(s,isUppercaseAscii(s.a));if(pop()!==0x4dd1)throw new Error('Letter check changed return address');
  if(!(s.f&1)){s.pc=0x4e9b;return s;}s.f=cp(s.a,0x20);if(s.f&1){s.pc=0x46b8;return s;}
  push(0x4ddc);s.pc=0xff70;return s;
}
