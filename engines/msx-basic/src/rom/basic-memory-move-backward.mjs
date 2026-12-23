import { checkBasicMemorySpace } from './basic-memory-space-check.mjs';
// $6250–$625D: check free space, then copy a range backward, inclusively.
export function moveBasicMemoryBackward(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x6250,0x6253].includes(s.pc))throw new RangeError('Unsupported backward move entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x6250){push(0x6253);s.pc=0x6267;Object.assign(s,checkBasicMemorySpace(memory,s));if(s.pc!==0x6253)return s;}
  push(s.bc);const saved=word(s.sp);setWord(s.sp,s.hl);s.hl=saved;s.bc=pop();
  for(let i=0;i<maxSteps;i++){
    push(0x6257);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x6257)throw new Error('DCOMPR changed return address');
    s.a=read(s.hl);write(s.bc,s.a);if(s.f&0x40){s.pc=pop();return s;}s.bc=(s.bc-1)&65535;s.hl=(s.hl-1)&65535;
  }
  throw new Error('BASIC backward move exceeded maxSteps');
}
