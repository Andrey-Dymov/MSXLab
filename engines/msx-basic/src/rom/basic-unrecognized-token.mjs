import { uppercaseAsciiAt } from './uppercase.mjs';
// $44EB–$44F9. H_NOTR remains a machine hook at $FF34.
export function processBasicUnrecognizedToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x44eb){push(0x44ee);s.pc=0xff34;return s;}
  if(s.pc!==0x44ee)throw new RangeError('Unsupported H_NOTR return');
  s.hl=(pop()-1)&65535;const old=s.a;s.a=(old-1)&255;
  s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
  write(0xf665,s.a);push(0x44f7);Object.assign(s,uppercaseAsciiAt(memory,s.hl));
  if(pop()!==0x44f7)throw new Error('Uppercase changed return address');s.pc=0x43cc;return s;
}
