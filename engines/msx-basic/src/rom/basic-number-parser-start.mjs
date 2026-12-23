import { getBasicCharacter } from './get-basic-character.mjs';
// FIN $3299–$32B6 and its integer-zero helper $2F99–$2FA1.
// Stops at hexadecimal parser $4EB8, digit handling $3386, or decimal/exponent dispatch $32B7.
export function beginBasicNumberParsing(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x3299,0x32b3].includes(s.pc))throw new RangeError('Unsupported FIN entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x3299){
  [s.de,s.hl]=[s.hl,s.de];s.bc=0x00ff;s.hl=0;push(0x32a2);
  write(0xf7f8,0);write(0xf7f9,0);s.a=2;write(0xf663,2);s.pc=pop();
  [s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl);s.f=cp(s.a,0x26);
  if(s.a===0x26){s.pc=0x4eb8;return s;}
  s.f=cp(s.a,0x2d);push((s.a<<8)|s.f);
  if(s.a!==0x2d){s.f=cp(s.a,0x2b);if(s.a!==0x2b)s.hl=(s.hl-1)&65535;}
  }
  push(0x32b4);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
  if(s.pc!==0x32b4)throw new Error('CHRGTR changed return address');
  s.pc=(s.f&1)?0x3386:0x32b7;return s;
}
