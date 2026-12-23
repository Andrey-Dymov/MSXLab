import { prepareBiosVramWriteAddress } from './bios-vram-set-write.mjs';

// $0802–$0818: return after border color, then start SCREEN 1 color-table fill.
// SETW stops before EI; interrupt delivery is the caller's responsibility.
export function beginBiosScreenColorFill(memory, registers, vdp) {
  const s={...registers};if(s.pc!==0x0802)throw new RangeError('Expected screen color return');
  const read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const af=pop();s.a=af>>>8;s.f=af&255;
  if(!(s.f&0x40)){s.pc=pop();return s;}
  s.a=(read(0xf3e9)<<4)&255;s.hl=0xf3ea;s.a|=read(s.hl);
  let bits=s.a,parity=0;while(bits){parity^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(parity?0:4);
  s.hl=read(0xf3bf)|(read(0xf3c0)<<8);s.bc=32;push((s.a<<8)|s.f);push(0x0819);s.pc=0x07df;
  return prepareBiosVramWriteAddress(memory,s,vdp);
}

// $07EA–$07EB: EI followed by RET; a pending IRQ can run at $0819.
export function enterBiosScreenColorFillBoundary(memory, registers) {
  const s={...registers};if(s.pc!==0x07ea)throw new RangeError('Expected SETW EI');
  s.iff1=true;s.iff2=true;s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&0xffff)<<8);s.sp=(s.sp+2)&0xffff;return s;
}

// One pass through $0819–$0823. Interrupts between the constituent Z80
// instructions are external; the caller can schedule them between passes.
export function stepBiosScreenColorFill(memory, registers, vdp) {
  const s={...registers};if(s.pc!==0x0819)throw new RangeError('Expected color-table fill loop');
  const read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  let af=pop();s.a=af>>>8;s.f=af&255;vdp.write(0x98,s.a);push(af);
  s.bc=(s.bc-1)&0xffff;s.a=(s.bc&255)|(s.bc>>>8);let bits=s.a,parity=0;while(bits){parity^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(parity?0:4);
  if(s.a){s.pc=0x0819;return s;}
  af=pop();s.a=af>>>8;s.f=af&255;s.pc=pop();return s;
}
