// BASIC $4279–$4294: parse the LIST/DELETE line range and prepare line search.
export function prepareBasicLineRange(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4279){s.de=0;push(s.de);if(s.f&0x40)s.pc=0x4288;else{s.de=pop();push(0x4283);s.pc=0x475f;return s;}}
  if(s.pc===0x4283){push(s.de);if(s.f&0x40)s.pc=0x4291;else{push(0x4287);s.pc=0x0008;return s;}}
  if(s.pc===0x4288){s.de=0xfffa;if(!(s.f&0x40)){push(0x428e);s.pc=0x475f;return s;}s.pc=0x428e;}
  if(s.pc===0x428e){if(!(s.f&0x40)){s.pc=0x4055;return s;}s.pc=0x4291;}
  if(s.pc===0x4291){[s.de,s.hl]=[s.hl,s.de];s.de=pop();s.pc=0x4293;}
  if(s.pc===0x4293){const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.hl);s.pc=0x4295;return s;}
  throw new RangeError('Unsupported BASIC line range entry');
}
