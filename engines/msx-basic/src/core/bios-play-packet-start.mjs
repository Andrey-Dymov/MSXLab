// PAL MSX1 BIOS music voice $114A–$1165: obtain a packet header and
// duration through internal GETQ, then yield before packet decoding.
export function stepBiosPlayPacketStart(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=(a,b)=>{const d=a-b,v=d&255;return(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const rlca=()=>{const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  switch(s.pc){
    case 0x114a:s.a=s.bc>>>8;write(0xfb3e,s.a);push(0x1151);s.pc=0x11e2;return s;
    case 0x1151:
      s.f=cp(s.a,0xff);if(s.f&0x40){s.pc=0x11b0;return s;}
      s.de=(s.a<<8)|(s.de&255);s.a&=0xe0;s.f=logic(s.a)|0x10;rlca();rlca();rlca();s.bc=(s.bc&0xff00)|s.a;
      s.a=s.de>>>8;s.a&=0x1f;s.f=logic(s.a)|0x10;write(s.hl,s.a);push(0x1163);s.pc=0x11e2;return s;
    case 0x1163:{s.hl=(s.hl-1)&65535;write(s.hl,s.a);const old=s.bc&255,c=(old+1)&255;s.bc=(s.bc&0xff00)|c;s.f=(s.f&1)|(c&0xa8)|(c===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.pc=0x1166;return s;}
    default:throw new RangeError('Unsupported BIOS packet start entry');
  }
}
