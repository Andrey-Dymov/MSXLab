import { getBasicCharacter } from './get-basic-character.mjs';
// $520E–$5228: evaluate an integer/byte operand. Expression and DAC conversion
// are separate routines; resume when they return to the indicated address.
export function stepBasicByteOperand(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const next=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  if(s.pc===0x520e){next(0x520f);s.pc=0x520f;}
  if(s.pc===0x521b){next(0x521c);s.pc=0x521c;}
  if(s.pc===0x520f){push(0x5212);s.pc=0x4c64;return s;}
  if(s.pc===0x521c){push(0x521f);s.pc=0x4c64;return s;}
  if(s.pc===0x521f){push(0x5222);s.pc=0x5212;return s;}
  if(s.pc===0x5212){push(s.hl);push(0x5216);s.pc=0x2f8a;return s;}
  if(s.pc===0x5216){[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.a=s.de>>>8;let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);s.pc=pop();return s;}
  if(s.pc===0x5222){if(!(s.f&0x40)){s.pc=0x475a;return s;}s.hl=(s.hl-1)&65535;next(0x5227);s.a=s.de&255;s.pc=pop();return s;}
  throw new RangeError('Unsupported byte operand entry');
}
