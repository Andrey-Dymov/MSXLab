// BASIC $4FC7–$4FCE: load LPOS or POS before byte-to-DAC conversion.
export function readBasicOutputPosition(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc===0x4fc7)s.a=memory.read(0xf415);
  else if(s.pc===0x4fcc)s.a=memory.read(0xf661);
  else throw new RangeError('Unsupported output position entry');
  s.pc=0x4fcf;return s;
}
