// BASIC $566C–$569E: prepare music-command string and stack frames.
export function beginBasicMusicString(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x566c){write(0xf956,s.de);write(0xf957,s.de>>>8);push(0x5673);s.pc=0x4c64;return s;}
  if(s.pc===0x5673){push(s.hl);s.de=0;push(s.de);push((s.a<<8)|s.f);s.pc=0x5679;}
  if(s.pc===0x5679){push(0x567c);s.pc=0x67d0;return s;}
  if(s.pc===0x567c){push(0x567f);s.pc=0x2edf;return s;}
  if(s.pc===0x567f){const b=s.bc&255,c=s.de>>>8,d=s.de&255;s.bc=(b<<8)|c;s.de=(d<<8)|d;s.a=b|c;s.f=logic(s.a);if(s.a!==0){s.a=d;s.f=logic(s.a);if(s.a!==0){push(s.bc);push(s.de);}}s.pc=0x568c;}
  if(s.pc===0x568c){const af=pop();s.a=af>>>8;s.f=af&255;write(0xfb3b,s.a);s.hl=pop();s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);if(s.a!==0){s.pc=0x569f;return s;}s.a=read(0xf958);s.f=logic(s.a);s.pc=s.a===0?0x5709:0x7494;return s;}
  throw new RangeError('Unsupported music string entry');
}
