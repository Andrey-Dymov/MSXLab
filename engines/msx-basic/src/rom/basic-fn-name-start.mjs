// BASIC $51A1–$51AC: check the FN token and prepare a function-name lookup.
// $51A2 is the inline SYNCHR parameter, not an instruction.
export function beginBasicFnName(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc===0x51a1){s.sp=(s.sp-1)&65535;memory.write(s.sp,0x51);s.sp=(s.sp-1)&65535;memory.write(s.sp,0xa2);s.pc=0x0008;return s;}
  if(s.pc!==0x51a3)throw new RangeError('Unsupported FN name entry');
  s.a=0x80;memory.write(0xf6a5,s.a);s.a|=memory.read(s.hl);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);s.bc=(s.bc&0xff00)|s.a;s.pc=0x5ea9;return s;
}
