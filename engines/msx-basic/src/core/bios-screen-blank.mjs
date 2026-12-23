// MSX1 BIOS $0577–$0587: temporarily blank display via VDP register 1.
// Stops before EI at $0588; subsequent shadow update and IRQ timing are external.
export function beginBiosScreenBlank(memory, registers, vdp) {
  const s={...registers};if(s.pc!==0x0577)throw new RangeError('Expected BIOS screen blanking entry');
  const value=memory.read(0xf3e0)&0xbf;s.bc=(value<<8)|1;
  vdp.write(0x99,value);vdp.write(0x99,0x81);
  s.a=0x81;s.f=0x84;s.iff1=false;s.iff2=false;s.pc=0x0588;return s;
}
