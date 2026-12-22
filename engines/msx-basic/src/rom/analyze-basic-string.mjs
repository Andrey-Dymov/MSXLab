import { getBasicCharacter } from './get-basic-character.mjs';
import { makeTemporaryStringDescriptor } from './temporary-string-descriptor.mjs';

// BASIC $6635–$6653, four entries. Stops at $6654 before descriptor-heap insertion.
export function analyzeBasicString(memory, registers, { onCharacterHook, maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x6635,0x6636,0x6638,0x6639].includes(s.pc))throw new RangeError('Unsupported string analysis entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x6635){s.hl=(s.hl-1)&65535;s.pc=0x6636;}
  if(s.pc===0x6636){s.bc=(0x22<<8)|(s.bc&255);s.pc=0x6638;}
  if(s.pc===0x6638){s.de=(s.bc&0xff00)|(s.de&255);s.pc=0x6639;}
  push(s.hl);s.bc=(s.bc&0xff00)|255;
  let found=false;
  for(let i=0;i<maxSteps;i++){
    s.hl=(s.hl+1)&65535;s.a=read(s.hl);const c=(s.bc+1)&255;s.bc=(s.bc&0xff00)|c;
    s.f=logical(s.a);
    if(s.a===0){found=true;break;}
    s.f=cp(s.a,s.de>>>8);if(s.a===(s.de>>>8)){found=true;break;}
    s.f=cp(s.a,s.bc>>>8);if(s.a===(s.bc>>>8)){found=true;break;}
  }
  if(!found)throw new Error('String analysis exceeded maxSteps');
  s.f=cp(s.a,0x22);
  if(s.a===0x22){push(0x664d);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x664d)throw new Error('CHRGTR changed return address');}
  const saved=word(s.sp);setWord(s.sp,s.hl);s.hl=(saved+1)&65535;
  [s.de,s.hl]=[s.hl,s.de];s.a=s.bc&255;push(0x6654);
  Object.assign(s,makeTemporaryStringDescriptor(memory,s));
  return s;
}
