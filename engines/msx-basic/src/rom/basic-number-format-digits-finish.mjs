import { placeBasicNumberSeparator } from './basic-number-format-separator.mjs';
import { writeBasicFormatDigits } from './basic-number-format-digits.mjs';
// $34C0–$34D5 and $34F0–$34F6: emit digits, trim zeroes and terminate text.
// Exponential formatting continues separately at $34D6.
export function finishBasicFormatDigits(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x368e)throw new RangeError('Expected first separator entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  Object.assign(s,placeBasicNumberSeparator(memory,s,{maxSteps}));if(s.pc!==0x34c0)return s;write(s.hl,0x30);
  if(s.f&0x40){push(0x34c5);s.hl=(s.hl+1)&65535;if(pop()!==0x34c5)throw new Error('Digit increment changed return address');}
  push(0x34c8);s.pc=0x36b3;Object.assign(s,writeBasicFormatDigits(memory,s));if(s.pc!==0x34c8)return s;
  let done=false;for(let i=0;i<maxSteps;i++){s.hl=(s.hl-1)&65535;s.a=read(s.hl);s.f=cp(s.a,0x30);if(s.a!==0x30){done=true;break;}}if(!done)throw new Error('Trailing-zero trim exceeded maxSteps');
  s.f=cp(s.a,0x2e);if(!(s.f&0x40)){push(0x34d3);s.hl=(s.hl+1)&65535;if(pop()!==0x34d3)throw new Error('Digit increment changed return address');}
  const af=pop();s.a=af>>>8;s.f=af&255;if(!(s.f&0x40)){s.pc=0x34d6;return s;}
  write(s.hl,0);[s.de,s.hl]=[s.hl,s.de];s.hl=0xf7c6;s.pc=pop();return s;
}
