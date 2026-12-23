// BASIC $51AD–$51C8: allow selected function tokens as statements or
// invoke H_ISMI; nonmatching tokens go to the syntax-error routine.
export function dispatchBasicFunctionStatement(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x51c6){s.pc=0x4055;return s;}
  if(s.pc!==0x51ad)throw new RangeError('Unsupported function statement entry');
  s.f=cp(s.a,0x7e);if(s.a!==0x7e){s.pc=0x4055;return s;}
  s.hl=(s.hl+1)&65535;s.a=memory.read(s.hl);s.hl=(s.hl+1)&65535;
  for(const [token,target] of [[0x83,0x696e],[0xa3,0x77bf],[0x85,0x77b1]]){s.f=cp(s.a,token);if(s.a===token){s.pc=target;return s;}}
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x51);s.sp=(s.sp-1)&65535;memory.write(s.sp,0xc6);s.pc=0xff7f;return s;
}
