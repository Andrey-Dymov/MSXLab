import { uppercaseAsciiAt } from './uppercase.mjs';
import { isUppercaseAscii } from './is-uppercase.mjs';
// BASIC $4326–$4355: skip graphics/high bytes or prepare keyword lookup.
// Stops at normal tokenizer branches or the machine-owned H_CRUS hook.
export function beginBasicNormalToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  s.hl=(s.hl+1)&65535;s.f=logical(s.a);
  if(s.f&0x80){s.pc=0x42c2;return s;}
  s.f=cp(s.a,1);
  if(s.a===1){s.a=read(s.hl);s.f=logical(s.a)|0x10;if(s.a===0){s.pc=0x42c6;return s;}s.hl=(s.hl+1)&65535;s.pc=0x42c2;return s;}
  s.hl=(s.hl-1)&65535;s.f=cp(s.a,0x3f);const question=!!(s.f&0x40);s.a=0x91;push(s.de);push(s.bc);
  if(question){s.pc=0x43a3;return s;}
  s.a=read(s.hl);s.f=cp(s.a,0x5f);if(s.a===0x5f){s.pc=0x43a3;return s;}
  s.de=0x3d26;push(0x434c);Object.assign(s,uppercaseAsciiAt(memory,s.hl));if(pop()!==0x434c)throw new Error('Uppercase changed return address');
  push(0x434f);Object.assign(s,isUppercaseAscii(s.a));if(pop()!==0x434f)throw new Error('Letter check changed return address');
  if(s.f&1){s.pc=0x441d;return s;}
  push(s.hl);push(0x4356);s.pc=0xff25;return s;
}
