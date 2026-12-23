// BASIC $2F99–$2FA1: store an integer in DAC and set its type.
export function storeBasicIntegerDac(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc===0x2f99){memory.write(0xf7f8,s.hl&255);memory.write(0xf7f9,s.hl>>>8);s.pc=0x2f9c;}
  if(s.pc===0x2f9c){s.a=2;s.pc=0x2f9e;}
  if(s.pc!==0x2f9e)throw new RangeError('Unsupported DAC store entry');
  memory.write(0xf663,s.a);s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
