// BASIC $44E0–$44EA: write a byte to KBUF and check remaining capacity.
export function writeBasicTokenByte(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  memory.write(s.de,s.a);s.de=(s.de+1)&65535;s.bc=(s.bc-1)&65535;s.a=(s.bc>>>8)|(s.bc&255);
  let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);
  if(s.a===0){s.de=(s.de&0xff00)|25;s.pc=0x406f;return s;}
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
