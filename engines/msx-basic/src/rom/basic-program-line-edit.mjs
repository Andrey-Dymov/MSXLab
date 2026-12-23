import { prepareBasicLinePointers } from './basic-line-pointer-prepare.mjs';
import { removeBasicProgramLines } from './basic-program-line-remove.mjs';
// $41FA–$4217: optionally remove an old line and prepare storage for insertion.
export function beginBasicProgramLineEdit(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x54ea)throw new RangeError('Expected line-pointer preparation entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  Object.assign(s,prepareBasicLinePointers(memory,s));if(s.pc!==0x41fa)return s;
  s.hl=pop();let af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();push(s.bc);
  if(s.f&1){push(0x4201);s.pc=0x5405;Object.assign(s,removeBasicProgramLines(memory,s,options));if(s.pc!==0x4201)return s;}
  s.de=pop();af=pop();s.a=af>>>8;s.f=af&255;push(s.de);
  if(s.f&0x40){s.pc=0x4237;return s;}
  s.de=pop();s.hl=0;setWord(0xf6b9,s.hl);s.hl=word(0xf6c2);
  const saved=word(s.sp);setWord(s.sp,s.hl);s.hl=saved;s.bc=pop();push(s.hl);
  const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  push(s.hl);push(0x4218);s.pc=0x6250;return s;
}
