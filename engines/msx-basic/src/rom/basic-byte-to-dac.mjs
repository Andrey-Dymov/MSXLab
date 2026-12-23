// BASIC $4FCF–$4FD4: prepare a byte/word in HL for integer DAC storage.
// Storage in $2F99 is a separate routine.
export function prepareBasicByteToDac(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc===0x4fcf){s.hl=(s.hl&0xff00)|s.a;s.a=0;s.f=0x44;s.pc=0x4fd1;}
  if(s.pc!==0x4fd1)throw new RangeError('Unsupported byte-to-DAC entry');
  s.hl=(s.a<<8)|(s.hl&255);s.pc=0x2f99;return s;
}
