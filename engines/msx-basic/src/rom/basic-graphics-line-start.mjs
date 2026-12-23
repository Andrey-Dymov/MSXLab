// BASIC $58A7–$58C0: parse LINE endpoints, colour and box option.
export function beginBasicGraphicsLine(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x58a7){push(0x58aa);s.pc=0x579c;return s;}
  if(s.pc===0x58aa){push(s.bc);push(s.de);push(0x58ad);s.pc=0x0008;return s;}
  if(s.pc===0x58ae){push(0x58b1);s.pc=0x57ab;return s;}
  if(s.pc===0x58b1){push(0x58b4);s.pc=0x584d;return s;}
  if(s.pc===0x58b4){s.de=pop();s.bc=pop();if(s.f&0x40){s.pc=0x58fc;return s;}push(0x58b9);s.pc=0x0008;return s;}
  if(s.pc===0x58ba){push(0x58bb);s.pc=0x0008;return s;}
  if(s.pc===0x58bc){if(s.f&0x40){s.pc=0x5912;return s;}s.pc=0x58bf;}
  if(s.pc===0x58bf){push(0x58c0);s.pc=0x0008;return s;}
  throw new RangeError('Unsupported LINE entry');
}
