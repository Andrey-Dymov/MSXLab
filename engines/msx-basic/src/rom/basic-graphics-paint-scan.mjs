// BASIC $5ADC–$5B0A: scan PAINT spans and preserve the cursor.
export function stepBasicGraphicsPaintScan(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), word = p => read(p) | (read(p + 1) << 8);
  const write = (p,v) => memory.write(p & 0xffff,v & 255), writeWord = (p,v) => { write(p,v);write(p+1,v>>>8); };
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (address,ret) => { push(ret); s.pc=address; };
  const logic = a => { let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return (a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0); };
  switch(s.pc) {
    case 0x5adc: call(0x012c,0x5adf);break;
    case 0x5adf: writeWord(0xf94f,s.de);writeWord(0xf951,s.hl);s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);s.a=s.bc&255;write(0xf955,s.a);s.pc=pop();break;
    case 0x5aed: call(0x0114,0x5af0);break;
    case 0x5af0: push(s.hl);push((s.a<<8)|s.f);s.hl=word(0xf942);s.a=read(0xf944);call(0x0117,0x5afb);break;
    case 0x5afb: { const af=pop();s.a=af>>>8;s.f=af&255;s.hl=pop();writeWord(0xf942,s.hl);write(0xf944,s.a);call(0x012f,0x5b06);break; }
    case 0x5b06: s.a=s.bc&255;write(0xf954,s.a);s.pc=pop();break;
    default: throw new RangeError('Unsupported graphics PAINT scan entry');
  }
  return s;
}
