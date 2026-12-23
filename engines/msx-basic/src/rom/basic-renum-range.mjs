// BASIC $5496–$54AE: locate and validate the lines selected by RENUM.
export function selectBasicRenumRange(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x5496){push(s.bc);push(0x549a);s.pc=0x4295;return s;}
  if(s.pc===0x549a){s.de=pop();push(s.de);push(s.bc);push(0x54a0);s.pc=0x4295;return s;}
  if(s.pc===0x54a0){s.hl=s.bc;s.de=pop();push(0x54a4);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x54a4)throw new Error('DCOMPR changed return address');[s.de,s.hl]=[s.hl,s.de];if(s.f&1){s.pc=0x475a;return s;}s.de=pop();s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;push(s.hl);push(s.de);s.pc=0x54bd;return s;}
  throw new RangeError('Unsupported RENUM range entry');
}
