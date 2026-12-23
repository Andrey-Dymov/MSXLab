// BASIC $5468–$5495: parse RENUM start, old line and increment.
export function parseBasicRenumArguments(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x5468){s.bc=10;push(s.bc);s.de=0;if(s.f&0x40){s.pc=0x5496;return s;}cp(0x2c);if(s.f&0x40)s.pc=0x547d;else{push(s.de);push(0x5478);s.pc=0x475f;return s;}}
  if(s.pc===0x5478){s.bc=s.de;s.de=pop();if(s.f&0x40){s.pc=0x5496;return s;}s.pc=0x547d;}
  if(s.pc===0x547d){push(0x547e);s.pc=0x0008;return s;}
  if(s.pc===0x547f){push(0x5482);s.pc=0x475f;return s;}
  if(s.pc===0x5482){if(s.f&0x40){s.pc=0x5496;return s;}const af=pop();s.a=af>>>8;s.f=af&255;push(0x5486);s.pc=0x0008;return s;}
  if(s.pc===0x5487){push(s.de);push(0x548b);s.pc=0x4769;return s;}
  if(s.pc===0x548b){if(!(s.f&0x40)){s.pc=0x4055;return s;}s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(!s.a){s.pc=0x475a;return s;}[s.de,s.hl]=[s.hl,s.de];const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;[s.de,s.hl]=[s.hl,s.de];s.pc=0x5496;return s;}
  throw new RangeError('Unsupported RENUM argument entry');
}
