import { uppercaseAsciiAt } from './uppercase.mjs';
import { normalizeEmptyDeviceName } from './empty-device-name.mjs';
// BASIC $55F8–$561C: normalise a device name and scan expansion slots.
export function scanBasicDeviceName(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|0x10;};
  if(s.pc===0x55f8){s.hl=pop();s.a=s.bc>>>8;cp(16);if(!(s.f&1))s.bc=0x0f00|(s.bc&255);s.pc=0x5600;}
  if(s.pc===0x5600){push(0x5603);const n=normalizeEmptyDeviceName(s.a,s.bc>>>8);s.a=n.a;s.f=n.f;s.de=n.de;s.bc=(n.b<<8)|(s.bc&255);if(pop()!==0x5603)throw new Error('Device name fix changed return address');s.pc=0x5603;}
  if(s.pc===0x5603){for(let i=0;i<256;i++){push(0x5606);Object.assign(s,uppercaseAsciiAt(memory,s.hl));if(pop()!==0x5606)throw new Error('Uppercase changed return address');write(s.de,s.a);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(!b)break;}s.a=0;s.f=0x44;write(s.de,0);s.bc=0x4000|(s.bc&255);s.de=0xfcc9;s.pc=0x5612;}
  for(let i=0;i<256;i++){
    if(s.pc===0x5612){s.a=read(s.de)&0x40;s.f=logic(s.a);if(s.a){s.pc=0x561d;return s;}s.pc=0x5617;}
    if(s.pc===0x5617){s.de=(s.de+1)&65535;const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(!b){s.pc=0x6e6b;return s;}s.pc=0x5612;}
  }
  throw new Error('Device slot scan exceeded limit');
}
