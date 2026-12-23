import { closeBasicChannel } from './close-basic-channel.mjs';
// $6D48–$6D54: distinguish direct keyboard input from file input.
// BIOS ISFLIO is an external boundary; file-close devices may also yield.
export function enterBasicDirectStatement(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x6d48){push(0x6d4b);s.pc=0x014a;return s;}
  if(s.pc===0x6d4b){if(s.f&0x40){s.pc=0x4640;return s;}s.a=0;s.f=0x44;push(0x6d52);s.pc=0x6b24;Object.assign(s,closeBasicChannel(memory,s));if(s.pc!==0x6d52)return s;}
  if(s.pc===0x6d52){s.pc=0x6e71;return s;}
  throw new RangeError('Unsupported direct-statement entry');
}
