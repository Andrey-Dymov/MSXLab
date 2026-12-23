// BASIC $501D–$5023: choose DEF USR or begin DEF FN.
export function dispatchBasicDef(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x501d)throw new RangeError('Unsupported DEF dispatch entry');
  const b=0xdd,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);
  if(s.f&0x40){s.pc=0x500e;return s;}
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x50);s.sp=(s.sp-1)&65535;memory.write(s.sp,0x24);s.pc=0x51a1;return s;
}
