import { getBasicCharacter } from './get-basic-character.mjs';
import { uppercaseAscii } from './uppercase.mjs';
// BASIC $44B4–$44D1: recognize &H and &O; actual conversion starts at $44D2.
export function classifyBasicRadixPrefix(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  s.f=cp(s.a,0x26);if(s.a!==0x26){s.pc=0x42e9;return s;}
  push(s.hl);push(0x44bb);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
  if(s.pc!==0x44bb)throw new Error('CHRGTR changed return address');s.hl=pop();
  push(0x44bf);Object.assign(s,uppercaseAscii(s.a));if(pop()!==0x44bf)throw new Error('Uppercase changed return address');
  s.f=cp(s.a,0x48);if(s.a===0x48){s.a=0x0c;s.pc=0x44d2;return s;}
  s.f=cp(s.a,0x4f);if(s.a===0x4f){s.a=0x0b;s.pc=0x44d2;return s;}
  s.a=0x26;s.pc=0x42e9;return s;
}
