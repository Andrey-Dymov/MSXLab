// MSX1 BIOS SETW internal entry $07DF–$07E9, before EI at $07EA.
// This sets the VDP write address via ports; it does not write VRAM or model IRQ.
export function prepareBiosVramWriteAddress(memory, registers, vdp) {
  const s={...registers};if(s.pc!==0x07df)throw new RangeError('Expected SETW entry');
  vdp.write(0x99,s.hl&255);s.a=((s.hl>>>8)&0x3f)|0x40;
  let bits=s.a,parity=0;while(bits){parity^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(parity?0:4);
  vdp.write(0x99,s.a);s.iff1=false;s.iff2=false;s.pc=0x07ea;return s;
}
