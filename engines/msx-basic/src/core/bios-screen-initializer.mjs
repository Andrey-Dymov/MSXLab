// MSX1 BIOS SCREEN 0/1/2 initializers immediately after $0577 returns.
// This sets mode variables and table bases; it stops at the next BIOS call.
// IRQ/EI, VRAM initialization, subsequent VDP writes and rendering are external.
export function prepareBiosScreenInitializer(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if([0x050e,0x0538,0x05d2].includes(s.pc)){push((s.pc+3)&65535);s.pc=0x0577;return s;}
  if(s.pc===0x0511){s.a=0;s.f=0x44;write(0xfcaf,0);write(0xfcb0,0);s.a=read(0xf3ae);write(0xf3b0,s.a);s.hl=word(0xf3b3);setWord(0xf922,s.hl);s.hl=word(0xf3b7);setWord(0xf924,s.hl);push(0x052d);s.pc=0x07f7;return s;}
  if(s.pc===0x053b){s.a=1;write(0xfcaf,1);write(0xfcb0,1);s.a=read(0xf3af);write(0xf3b0,s.a);s.hl=word(0xf3bd);setWord(0xf922,s.hl);s.hl=word(0xf3c1);setWord(0xf924,s.hl);s.hl=word(0xf3c5);setWord(0xf926,s.hl);s.hl=word(0xf3c3);setWord(0xf928,s.hl);push(0x0564);s.pc=0x07f7;return s;}
  if(s.pc===0x05d5){s.a=2;write(0xfcaf,2);s.hl=word(0xf3cf);setWord(0xf926,s.hl);s.hl=word(0xf3cd);setWord(0xf928,s.hl);s.hl=word(0xf3c7);push(0x05ec);s.pc=0x07df;return s;}
  throw new RangeError('Unsupported BIOS screen initializer entry');
}
