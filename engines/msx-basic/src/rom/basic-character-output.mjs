// BASIC $7367–$7373: output a character, expanding LF to LF/CR.
export function outputBasicCharacter(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x7367){push(0x7368);s.pc=0x0018;return s;}
  if(s.pc===0x7368){const b=10,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&0x40)){s.pc=pop();return s;}s.a=13;push(0x736e);s.pc=0x0018;return s;}
  if(s.pc===0x736e){push(0x7371);s.pc=0x7331;return s;}
  if(s.pc===0x7371){s.a=10;s.pc=pop();return s;}
  throw new RangeError('Unsupported BASIC character output entry');
}
