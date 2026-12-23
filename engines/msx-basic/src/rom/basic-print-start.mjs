import { getBasicCharacter } from './get-basic-character.mjs';
// $4A24–$4A4D, plus $6D57–$6D59: start PRINT and classify its first item.
// Output, expressions, file redirection, USING, TAB and SPC remain boundaries.
export function beginBasicPrint(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4a24){s.bc=(s.bc&0xff00)|2;push(0x4a29);s.f=cp(s.a,0x23);if(s.a===0x23){s.pc=0x6d5a;return s;}if(pop()!==0x4a29)throw new Error('Redirect changed return address');s.pc=0x4a29;}
  if(s.pc===0x4a29){s.hl=(s.hl-1)&65535;push(0x4a2b);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x4a2b)throw new Error('CHRGTR changed return address');if(s.f&0x40){push(0x4a2e);s.pc=0x7328;return s;}s.pc=0x4a2e;}
  if(s.pc!==0x4a2e)throw new RangeError('Unsupported PRINT entry');
  if(s.f&0x40){s.pc=0x4aff;return s;}
  s.f=cp(s.a,0xe4);if(s.a===0xe4){s.pc=0x60b1;return s;}
  s.f=cp(s.a,0xdb);if(s.a===0xdb){s.pc=0x4ac6;return s;}
  s.f=cp(s.a,0xdf);if(s.a===0xdf){s.pc=0x4ac6;return s;}
  push(s.hl);s.f=cp(s.a,0x2c);if(s.a===0x2c){s.pc=0x4a94;return s;}
  s.f=cp(s.a,0x3b);if(s.a===0x3b){s.pc=0x4afa;return s;}
  s.bc=pop();push(0x4a4e);s.pc=0x4c64;return s;
}
