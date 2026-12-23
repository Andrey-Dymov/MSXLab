// BASIC $53E2–$5404: locate and validate the DELETE line range.
export function beginBasicDelete(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const exchange=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x53e2){push(0x53e5);s.pc=0x4279;return s;}
  if(s.pc===0x53e5){push(s.bc);push(0x53e9);s.pc=0x54ea;return s;}
  if(s.pc===0x53e9){s.bc=pop();s.de=pop();push(s.bc);push(s.bc);push(0x53f0);s.pc=0x4295;return s;}
  if(s.pc===0x53f0){if(s.f&1){s.de=s.hl;exchange();push(s.hl);push(0x53f7);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x53f7)throw new Error('DCOMPR changed return address');}s.pc=0x53f7;}
  if(s.pc===0x53f7){if(!(s.f&1)){s.pc=0x475a;return s;}s.hl=0x3fd7;push(0x5400);s.pc=0x6678;return s;}
  if(s.pc===0x5400){s.bc=pop();s.hl=0x4237;exchange();s.pc=0x5405;return s;}
  throw new RangeError('Unsupported DELETE entry');
}
