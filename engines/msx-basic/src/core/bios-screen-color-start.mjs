// MSX1 BIOS $07F7–$0801: select text/graphics color setup.
// Stops before text color routine $0824 or border register routine $0832.
export function beginBiosScreenColor(memory, registers) {
  const s={...registers};if(s.pc!==0x07f7)throw new RangeError('Expected screen color entry');
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const old=memory.read(0xfcaf);s.a=(old-1)&255;
  s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
  if(s.f&0x80){s.pc=0x0824;return s;}
  push((s.a<<8)|s.f);push(0x0802);s.pc=0x0832;return s;
}

// $0824–$083A: pack text foreground/background or load border color;
// stop before the shared VDP register writer $057F.
export function prepareBiosScreenColor(memory, registers) {
  const s={...registers};
  if(s.pc===0x0824){s.a=(memory.read(0xf3e9)<<4)&255;s.hl=0xf3ea;s.a|=memory.read(s.hl);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);}
  else if(s.pc===0x0832)s.a=memory.read(0xf3eb);
  else throw new RangeError('Unsupported BIOS screen color entry');
  s.bc=(s.a<<8)|7;s.pc=0x057f;return s;
}
