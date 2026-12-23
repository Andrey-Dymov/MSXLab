import { checkBasicMemorySpace } from './basic-memory-space-check.mjs';
// $625E–$6267: reserve C words above STREND, then use the shared stack check.
export function checkBasicStackWords(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x625e)throw new RangeError('Unsupported stack words check entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const addHL=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  push(s.hl);s.hl=read(0xf6c6)|(read(0xf6c7)<<8);s.bc&=255;addHL(s.bc);addHL(s.bc);s.a=0xe5;s.pc=0x6268;return checkBasicMemorySpace(memory,s);
}
