// BASIC $34EF–$34F6: finish the prewritten zero and return its text buffer.
export function finishBasicFormatZero(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x34ef && s.pc!==0x34f0)throw new RangeError('Unsupported zero-format entry');
  if(s.pc===0x34ef)s.hl=(s.hl+1)&65535;
  memory.write(s.hl,0);[s.de,s.hl]=[s.hl,s.de];s.hl=0xf7c6;
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
