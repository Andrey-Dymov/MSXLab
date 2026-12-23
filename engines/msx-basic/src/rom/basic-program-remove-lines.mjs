// BASIC $5405–$541B: compact program text after deleting lines.
export function removeBasicProgramLines(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x5405)throw new RangeError('Unsupported program removal entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  [s.de,s.hl]=[s.hl,s.de];s.hl=read(0xf6c2)|(read(0xf6c3)<<8);
  for(let n=0;n<65536;n++){
    s.a=read(s.de);write(s.bc,s.a);s.bc=(s.bc+1)&65535;s.de=(s.de+1)&65535;
    push(0x540e);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x540e)throw new Error('DCOMPR changed return address');
    if(s.f&0x40){s.hl=s.bc;for(const p of [0xf6c2,0xf6c4,0xf6c6]){write(p,s.hl);write(p+1,s.hl>>>8);}s.pc=pop();return s;}
  }
  throw new Error('Program removal exceeded memory size');
}
