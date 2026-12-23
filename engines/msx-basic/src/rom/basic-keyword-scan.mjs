import { uppercaseAsciiAt } from './uppercase.mjs';
// BASIC $4366–$437E and $4398–$43A1. Searches original ROM keyword lists.
// Stops at H_ISRE for a match or $44EB when the list is exhausted.
export function scanBasicKeyword(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  let phase=0x4366;
  for(let i=0;i<maxSteps;i++){
    if(phase===0x4366){
      push(0x4369);Object.assign(s,uppercaseAsciiAt(memory,s.hl));if(pop()!==0x4369)throw new Error('Uppercase changed return address');
      s.bc=(s.bc&0xff00)|s.a;s.a=read(s.de)&0x7f;s.f=logical(s.a)|0x10;
      if(s.a===0){s.pc=0x44eb;return s;}
      s.hl=(s.hl+1)&65535;s.f=cp(s.a,s.bc&255);
      if(!(s.f&0x40)){s.hl=pop();phase=0x4399;continue;}
      s.a=read(s.de);s.de=(s.de+1)&65535;s.f=logical(s.a);
      if(!(s.f&0x80))continue;
      const af=pop();s.a=af>>>8;s.f=af&255;s.a=read(s.de);push(0x437f);s.pc=0xff2a;return s;
    }
    s.a=read(s.de);s.de=(s.de+1)&65535;s.f=logical(s.a);
    if(!(s.f&0x80))continue;
    s.de=(s.de+1)&65535;push(s.hl);phase=0x4366;
  }
  throw new Error('BASIC keyword scan exceeded maxSteps');
}
