// BASIC RAM search $7D5D–$7D70; the $7D71 page adjustment is a boundary.
// Memory must implement actual slot behaviour: writes to ROM may be ignored.
// Each $7D60 step probes one byte, restores its original value, and advances.
export function stepBasicRamProbe(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const cpl=()=>{s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;};
  switch(s.pc){
    case 0x7d5d:s.hl=0xef00;s.pc=0x7d60;break;
    case 0x7d60:s.a=read(s.hl);cpl();write(s.hl,s.a);cp(read(s.hl));cpl();write(s.hl,s.a);if(!(s.f&0x40)){s.pc=0x7d71;break;}s.hl=(s.hl&0xff00)|inc(s.hl&255);if(!(s.f&0x40)){s.pc=0x7d60;break;}s.a=dec(s.hl>>>8);if(!(s.f&0x80)){s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;break;}s.hl=(s.a<<8)|(s.hl&255);s.pc=0x7d60;break;
    default:throw new RangeError('Unsupported BASIC RAM probe entry');
  }
  return s;
}
