// $54EA–$54F0: skip pointer conversion unless PTRFLG is set.
export function prepareBasicLinePointers(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x54ea)throw new RangeError('Unsupported pointer conversion entry');
  s.a=memory.read(0xf6a9);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);
  if(s.a===0){s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;}else s.pc=0x54f7;
  return s;
}
