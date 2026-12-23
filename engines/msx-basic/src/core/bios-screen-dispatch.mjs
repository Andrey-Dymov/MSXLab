// MSX1 BIOS CHGMOD dispatcher $005F -> $084F–$085C.
// This only selects the initializer: it does not change mode or draw a screen.
export function dispatchBiosScreenMode(memory, registers) {
  const s={...registers};if(s.pc!==0x005f&&s.pc!==0x084f)throw new RangeError('Expected CHGMOD entry');
  const dec=()=>{const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;};
  dec();if(s.f&0x80){s.pc=0x050e;return s;}if(s.f&0x40){s.pc=0x0538;return s;}
  dec();s.pc=(s.f&0x40)?0x05d2:0x061f;return s;
}
