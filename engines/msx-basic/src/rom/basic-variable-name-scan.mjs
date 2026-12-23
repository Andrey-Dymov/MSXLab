import { getBasicCharacter } from './get-basic-character.mjs';
import { isUppercaseAscii, isUppercaseAsciiAt } from './is-uppercase.mjs';
// BASIC $5EA4–$5EC4: initialize variable lookup and scan significant name
// characters. H_PTRG and suffix/type selection are boundaries.
export function scanBasicVariableName(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const advance=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  const upper=(ret,at)=>{push(ret);Object.assign(s,at?isUppercaseAsciiAt(memory,s.hl):isUppercaseAscii(s.a));if(pop()!==ret)throw new Error('Letter check changed return address');};
  if(s.pc===0x5ea4){s.a=0;s.f=0x44;memory.write(0xf662,0);s.bc=(s.bc&0xff00)|read(s.hl);s.pc=0x5ea9;}
  if(s.pc===0x5ea9){push(0x5eac);s.pc=0xffa2;return s;}
  if(s.pc!==0x5eac)throw new RangeError('Unsupported variable-name scan entry');
  upper(0x5eaf,true);if(s.f&1){s.pc=0x4055;return s;}s.a=0;s.f=0x44;s.bc&=255;advance(0x5eb5);
  if(!(s.f&1)){upper(0x5eba,false);if(s.f&1){s.pc=0x5ec5;return s;}}
  s.bc=(s.a<<8)|(s.bc&255);
  for(let i=0;i<65536;i++){advance(0x5ebe);if(s.f&1)continue;upper(0x5ec3,false);if(!(s.f&1))continue;s.pc=0x5ec5;return s;}
  throw new Error('BASIC variable name scan exceeded 64 KiB');
}
