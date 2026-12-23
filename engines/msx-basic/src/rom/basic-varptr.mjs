import { getBasicCharacter } from './get-basic-character.mjs';
// $4E41–$4E63: VARPTR argument and lookup stages. $4E43/$4E57
// are inline syntax parameters. Variable and channel lookups are boundaries.
export function stepBasicVarptr(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4e41){push(0x4e42);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==0x4e42)throw new Error('CHRGTR changed return address');}
  if(s.pc===0x4e42){push(0x4e43);s.pc=0x0008;return s;}
  if(s.pc===0x4e44){const b=0x23,d=s.a-b;s.f=(d&0x80)|(b&0x28)|(d===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);if(s.a===b){push(0x4e4b);s.pc=0x521b;return s;}s.pc=0x4e53;}
  if(s.pc===0x4e4b){push(s.hl);push(0x4e4f);s.pc=0x6a6d;return s;}
  if(s.pc===0x4e4f){[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=0x4e56;}
  if(s.pc===0x4e53){push(0x4e56);s.pc=0x5f5d;return s;}
  if(s.pc===0x4e56){push(0x4e57);s.pc=0x0008;return s;}
  if(s.pc===0x4e58){push(s.hl);[s.de,s.hl]=[s.hl,s.de];s.a=(s.hl>>>8)|(s.hl&255);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);if(s.a===0){s.pc=0x475a;return s;}push(0x4e62);s.pc=0x2f99;return s;}
  if(s.pc===0x4e62){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported VARPTR entry');
}
