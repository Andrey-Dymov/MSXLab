// BASIC $4FC1–$4FC6: compute an unsigned 16-bit difference for conversion.
export function subtractBasicUnsignedWords(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4fc1)throw new RangeError('Unsupported unsigned difference entry');
  const a=s.hl,b=s.de,d=a-b,v=d&65535;
  s.hl=v;s.f=((v>>>8)&0xa8)|(v===0?0x40:0)|((a^b^d)&0x1000?0x10:0)|(((a^b)&(a^v)&0x8000)?4:0)|2|(d<0?1:0);
  s.pc=0x3236;return s;
}
