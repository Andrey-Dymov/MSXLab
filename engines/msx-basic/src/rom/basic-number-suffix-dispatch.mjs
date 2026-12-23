import { getBasicCharacter } from './get-basic-character.mjs';
// FIN $32B7–$32D7, $32DD–$32F8. Exponent type selection at $28,
// type conversion $3377, fractional $334F and typed suffixes remain boundaries.
export function dispatchBasicNumberSuffix(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x32b7)throw new RangeError('Unsupported number suffix entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  s.f=cp(s.a,0x2e);if(s.a===0x2e){s.pc=0x334f;return s;}
  s.f=cp(s.a,0x65);if(s.a!==0x65)s.f=cp(s.a,0x45);
  if(s.f&0x40){
    push(s.hl);push(0x32c6);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
    if(s.pc!==0x32c6)throw new Error('CHRGTR changed return address');
    s.f=cp(s.a,0x6c);if(s.a!==0x6c){s.f=cp(s.a,0x4c);if(s.a!==0x4c){s.f=cp(s.a,0x71);if(s.a!==0x71)s.f=cp(s.a,0x51);}}
    s.hl=pop();if(!(s.f&0x40)){push(0x32d8);s.pc=0x28;return s;}s.a=read(s.hl);
  }
  s.f=cp(s.a,0x25);if(s.a===0x25){s.pc=0x3362;return s;}
  s.f=cp(s.a,0x23);if(s.a===0x23){s.pc=0x3370;return s;}
  s.f=cp(s.a,0x21);if(s.a===0x21){s.pc=0x3371;return s;}
  s.f=cp(s.a,0x64);if(s.a!==0x64){s.f=cp(s.a,0x44);if(s.a!==0x44){s.pc=0x331e;return s;}}
  s.f=logical(s.a);push(0x32f9);s.pc=0x3377;return s;
}
