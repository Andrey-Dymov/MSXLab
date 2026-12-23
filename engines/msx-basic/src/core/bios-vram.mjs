// MSX1 BIOS RDVRM $004A and WRTVRM $004D for the VdpVram port model.
// Models register, flags, stack and VRAM port effects, not timing or interrupts.
export function executeBiosVram(memory, registers, vdp) {
  const s={...registers};if(s.pc!==0x004a&&s.pc!==0x004d)throw new RangeError('Expected RDVRM or WRTVRM');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const isWrite=s.pc===0x004d;
  if(isWrite)push((s.a<<8)|s.f);
  push(isWrite?0x07d1:0x07da);
  vdp.write(0x99,s.hl&255);const high=(s.hl>>>8)&0x3f;vdp.write(0x99,high|(isWrite?0x40:0));
  s.sp=(s.sp+2)&65535;s.iff1=true;s.iff2=true;
  if(isWrite){const af=pop();s.a=af>>>8;s.f=af&255;vdp.write(0x98,s.a);}
  else{let b=high,p=0;while(b){p^=b&1;b>>>=1;}s.f=(high&0xa8)|(high===0?0x40:0)|(p?0:4)|0x10;s.a=vdp.read(0x98);}
  s.pc=pop();return s;
}
