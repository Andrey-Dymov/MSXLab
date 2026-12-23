// BASIC $5A38–$5A70: scan a PAINT span and retain its next boundary.
export function stepBasicGraphicsPaintSpan(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), word = p => read(p) | (read(p + 1) << 8);
  const write = (p,v) => memory.write(p & 0xffff,v & 255), writeWord = (p,v) => { write(p,v);write(p+1,v>>>8); };
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (address,ret) => { push(ret); s.pc=address; };
  const logic = a => { let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return (a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0); };
  switch(s.pc) {
    case 0x5a38: s.de=pop();if(s.f&1){s.pc=0x5a1f;break;}s.bc&=255;call(0x5adc,0x5a40);break;
    case 0x5a40: if(s.f&0x40){s.pc=0x5a1f;break;}s.a=0;s.f=0x44;write(0xf94a,0);call(0x5aed,0x5a4a);break;
    case 0x5a4a: {
      s.de=s.hl;s.f=logic(s.a);if(s.a===0){s.pc=0x5a69;break;}
      s.hl=(s.hl-2)&0xffff;s.a=s.hl>>>8;const before=s.a,sum=before+before;s.a=sum&255;
      s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((before&15)*2>15)?0x10:0)|(((~(before^before)&(before^s.a))&0x80)?4:0)|(sum>255?1:0);
      if(s.f&1){s.pc=0x5a69;break;}writeWord(0xf94d,s.de);call(0x0114,0x5a5c);break;
    }
    case 0x5a5c: writeWord(0xf94b,s.hl);write(0xf949,s.a);s.a=(~read(0xf953))&255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;write(0xf94a,s.a);s.pc=0x5a69;break;
    case 0x5a69: { const before=word(0xf951),sum=before+s.de;s.hl=sum&0xffff;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>0xffff?1:0);[s.de,s.hl]=[s.hl,s.de];call(0x5ac2,0x5a71);break; }
    default: throw new RangeError('Unsupported graphics PAINT span entry');
  }
  return s;
}
