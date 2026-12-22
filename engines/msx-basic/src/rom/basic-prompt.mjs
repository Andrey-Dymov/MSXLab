import { beginEndPrinterOutput } from './end-printer-output.mjs';
import { beginBasicMessageOutput } from './basic-message-output.mjs';
import { closeBasicChannel } from './close-basic-channel.mjs';
// BASIC $411E–$4133. Stops at machine services or unported routines;
// resume at their return address with the state produced by that service.
export function stepBasicPrompt(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x411e){s.bc=pop();s.pc=0x411f;}
  if(s.pc===0x411f){push(0x4122);s.pc=0x00d2;return s;}
  if(s.pc===0x4122){push(0x4125);Object.assign(s,beginEndPrinterOutput(memory,s));if(s.pc!==0x4125)return s;}
  if(s.pc===0x4125){push(0x4128);s.pc=0x6d7b;Object.assign(s,closeBasicChannel(memory,s));if(s.pc!==0x4128)return s;}
  if(s.pc===0x4128){push(0x412b);s.pc=0xff07;return s;}
  if(s.pc===0x412b){
    push(0x412e);s.a=read(0xf661);let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}
    s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);
    if(s.a!==0){s.pc=0x7328;return s;}s.pc=pop();
  }
  if(s.pc===0x412e){s.hl=0x3fd7;push(0x4134);s.pc=0x6678;return beginBasicMessageOutput(memory,s,options);}
  throw new RangeError('Unsupported prompt entry');
}
