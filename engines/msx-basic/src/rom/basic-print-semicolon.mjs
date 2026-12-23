import { getBasicCharacter } from './get-basic-character.mjs';
// $4AFA–$4AFE: restore the text pointer and advance past PRINT's separator.
export function continueBasicPrintSemicolon(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4afa)throw new RangeError('Unsupported PRINT semicolon entry');
  s.hl=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x4a);s.sp=(s.sp-1)&65535;memory.write(s.sp,0xfc);
  Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));
  if(s.pc!==0x4afc)throw new Error('CHRGTR changed return address');
  s.pc=0x4a2e;return s;
}
