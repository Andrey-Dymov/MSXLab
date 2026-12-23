import { getBasicCharacter } from './get-basic-character.mjs';
import { uppercaseAscii } from './uppercase.mjs';
// $4EB8–$4EFB converts &B, &O and &H text into the BASIC integer DAC.
export function parseBasicRadixNumber(memory, registers, { onCharacterHook, maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4eb8)throw new RangeError('Unsupported radix parser entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const upper=ret=>{push(ret);Object.assign(s,uppercaseAscii(s.a));if(pop()!==ret)throw new Error('Uppercase changed return address');};
  s.de=0;push(0x4ebc);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x4ebc)throw new Error('CHRGTR changed return address');upper(0x4ebf);
  s.bc=0x0102;s.f=cp(s.a,0x42);
  if(s.a!==0x42){s.bc=0x0308;s.f=cp(s.a,0x4f);if(s.a!==0x4f){s.bc=0x0410;s.f=cp(s.a,0x48);if(s.a!==0x48){s.pc=0x4055;return s;}}}
  for(let i=0;i<maxSteps;i++){
    s.hl=(s.hl+1)&65535;s.a=read(s.hl);[s.de,s.hl]=[s.hl,s.de];upper(0x4edb);s.f=cp(s.a,0x3a);
    let invalid=false;if(!(s.f&1)){s.f=cp(s.a,0x41);if(s.f&1)invalid=true;else [s.a,s.f]=sub(s.a,7);}
    if(!invalid){[s.a,s.f]=sub(s.a,0x30);s.f=cp(s.a,s.bc&255);invalid=!(s.f&1);}
    if(invalid){push(0x4efa);write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.a=2;write(0xf663,2);if(pop()!==0x4efa)throw new Error('DAC write changed return address');[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;}
    push(s.bc);let b=s.bc>>>8;
    do {const old=s.hl,sum=old+old;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)*2>0xfff)?0x10:0)|(sum>65535?1:0);if(s.f&1){s.pc=0x4067;return s;}b=(b-1)&255;s.bc=(b<<8)|(s.bc&255);}while(b!==0);
    s.bc=pop();s.a|=s.hl&255;s.f=logical(s.a);s.hl=(s.hl&0xff00)|s.a;[s.de,s.hl]=[s.hl,s.de];
  }
  throw new Error('Radix parser exceeded maxSteps');
}
