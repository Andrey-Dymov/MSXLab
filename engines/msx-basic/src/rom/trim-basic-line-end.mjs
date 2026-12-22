// BASIC $4514–$4523: scan backwards over space, tab and LF; HL ends one
// byte after the last other character. The caller supplies the line boundary.
export function trimBasicLineEnd(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  for(let i=0;i<maxSteps;i++){
    s.hl=(s.hl-1)&65535;s.a=read(s.hl);s.f=cp(s.a,0x20);if(s.a===0x20)continue;
    s.f=cp(s.a,9);if(s.a===9)continue;s.f=cp(s.a,10);if(s.a===10)continue;
    s.hl=(s.hl+1)&65535;s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
  }
  throw new Error('BASIC line trim exceeded maxSteps');
}
