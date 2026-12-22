import { beginEndPrinterOutput } from './end-printer-output.mjs';
import { restoreScreenOutput } from './restore-screen-output.mjs';

// BASIC $62F0–$631A, with printer and screen procedures kept as separate calls.
// A nonempty printer line yields at BIOS LPTOUT; resume the printer separately,
// then re-enter here with the returned PC ($62FD). Machine hooks remain external.
export function resetBasicStack(memory, registers, { onStackHook, onFinishInputHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=value=>{s.sp=(s.sp-1)&65535;write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;write(s.sp,value);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x62f0){
    push(0x62f3);
    if(onStackHook)onStackHook(memory,s);else if(read(0xfeda)!==0xc9)throw new Error('H_STKE requires a machine hook');
    if(pop()!==0x62f3)throw new Error('H_STKE changed its return address');
    s.sp=s.hl;s.hl=0xf67a;setWord(0xf678,s.hl);
    push(0x62fd);Object.assign(s,beginEndPrinterOutput(memory,s));
  }
  if(s.pc===0x62fd){push(0x6300);Object.assign(s,restoreScreenOutput(memory,s,{onFinishInputHook}));}
  if(s.pc===0x6300){
    s.a=0;s.f=0x44;s.hl=0;
    setWord(0xf6e6,0);write(0xf7b7,0);setWord(0xf74e,0);setWord(0xf7ba,0);setWord(0xf6e4,0);write(0xf6a5,0);
    push(s.hl);push(s.bc);s.hl=word(0xf6a7);s.pc=pop();
  }
  return s;
}
