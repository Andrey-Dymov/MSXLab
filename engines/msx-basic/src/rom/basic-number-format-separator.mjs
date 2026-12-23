// BASIC $368E–$36B2: decimal point, leading zeroes and digit-group separator.
export function placeBasicNumberSeparator(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x368e,0x36a0,0x36a1].includes(s.pc))throw new RangeError('Unsupported separator entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  if(s.pc===0x368e||s.pc===0x36a0){let b=dec(s.bc>>>8);s.bc=(b<<8)|(s.bc&255);
    if(s.pc===0x368e&&(s.f&0x80)){setWord(0xf6bc,s.hl);write(s.hl,0x2e);for(let i=0;i<maxSteps;i++){s.hl=(s.hl+1)&65535;write(s.hl,0x30);b=inc(s.bc>>>8);s.bc=(b<<8)|b;if(b===0){s.hl=(s.hl+1)&65535;s.pc=pop();return s;}}throw new Error('Leading-zero formatting exceeded maxSteps');}}
  if(s.f&0x40){write(s.hl,0x2e);setWord(0xf6bc,s.hl);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|(s.bc>>>8);s.pc=pop();return s;}
  const c=dec(s.bc&255);s.bc=(s.bc&0xff00)|c;if(c===0){write(s.hl,0x2c);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|3;}s.pc=pop();return s;
}
