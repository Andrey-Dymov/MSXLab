// BASIC initialization $7C76–$7C8E. RAM/slot mapping must already be initialized.
// The RAM search at $7D5D is a separate boundary.
export function stepBasicInitStart(memory, registers) {
  if(registers.pc!==0x7c76)throw new RangeError('Unsupported BASIC initialization entry');
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  s.sp=0xf376;s.bc=0x022f;s.de=0xfd9b;s.hl=0xfd9a;write(s.hl,0xc9);
  // LDIR copies sequentially; its source and target deliberately overlap.
  do{const byte=read(s.hl);write(s.de,byte);s.hl=(s.hl+1)&0xffff;s.de=(s.de+1)&0xffff;s.bc=(s.bc-1)&0xffff;
    // WebMSX clears undocumented flag bits 3 and 5 for LDIR.
    s.f=(s.f&0xc1)|(s.bc?4:0);
  }while(s.bc);
  s.hl=0xf380;write(0xfc4a,s.hl);write(0xfc4b,s.hl>>>8);
  s.sp=(s.sp-1)&0xffff;write(s.sp,0x7c);s.sp=(s.sp-1)&0xffff;write(s.sp,0x8f);s.pc=0x7d5d;
  return s;
}
