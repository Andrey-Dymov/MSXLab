// MSX1 BIOS $0589–$0593: update the VDP register shadow and return.
// This models instruction effects only; IRQ dispatch after EI is external.
export function finishBiosScreenRegisterWrite(memory, registers) {
  const s={...registers};if(s.pc!==0x0589)throw new RangeError('Expected screen register shadow entry');
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  push(s.hl);s.pc=0x058a;return resumeBiosScreenRegisterWrite(memory,s);
}

// $058A–$0593: the PUSH HL at $0589 has already run. This entry can
// resume after an interrupt accepted at the instruction following EI.
export function resumeBiosScreenRegisterWrite(memory, registers) {
  const s={...registers};if(s.pc!==0x058a)throw new RangeError('Expected screen register shadow resume');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  s.a=s.bc>>>8;s.bc&=255;const base=0xf3df,sum=base+s.bc;s.hl=sum&65535;
  s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((base&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  write(s.hl,s.a);s.hl=pop();s.pc=pop();return s;
}
