// BASIC $537E–$53E1: render a numeric token into LIST's output buffer.
export function outputBasicListNumber(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 65535], ['sp', 65535], ['hl', 65535], ['bc', 65535], ['de', 65535], ['a', 255], ['f', 255]])
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  if (s.pc !== 0x537e) throw new RangeError('Unsupported LIST number output entry');
  const read = p => memory.read(p & 65535), write = (p, v) => memory.write(p & 65535, v & 255);
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 65535; return v; };
  const cp = b => { const d = s.a - b, v = d & 255; s.f = (v & 0x80) | (b & 0x28) | (v === 0 ? 0x40 : 0) | ((s.a ^ b ^ d) & 0x10) | (((s.a ^ b) & (s.a ^ v) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0); };
  const logic = () => { let x=s.a, parity=0; while(x){parity^=x&1;x>>>=1;} s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(parity?0:4); };
  const setE = e => { s.de = (s.de & 0xff00) | e; };
  const put = () => { write(s.bc, s.a); s.bc=(s.bc+1)&65535; const old=s.de>>>8, v=(old-1)&255; s.de=(v<<8)|(s.de&255); s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2; if(v===0){s.pc=pop();return false;} return true; };
  s.bc=pop(); s.de=pop(); s.a=read(0xf668); setE(0x4f); cp(0x0b);
  if (!(s.f&0x40)) { cp(0x0c); setE(0x48); }
  if (s.f&0x40) { s.a=0x26; if(!put())return s; s.a=s.de&255; if(!put())return s; }
  s.a=read(0xf669); cp(4); setE(0);
  if (!(s.f&1)) { setE(0x21); if (!(s.f&0x40)) setE(0x23); }
  s.a=read(s.hl); cp(0x20); if(s.f&0x40)s.hl=(s.hl+1)&65535;
  for(let n=0;n<65536;n++) {
    s.a=read(s.hl); s.hl=(s.hl+1)&65535; logic();
    if(s.a===0) { s.a=s.de&255; logic(); if(s.a!==0&&!put())return s; s.hl=read(0xf666)|(read(0xf667)<<8);s.pc=0x5293;return s; }
    if(!put())return s;
    s.a=read(0xf669);cp(4);if(s.f&1)continue;
    s.bc=(s.bc-1)&65535;s.a=read(s.bc);s.bc=(s.bc+1)&65535;
    if(s.f&0x40){cp(0x2e);if(s.f&0x40){setE(0);continue;}}
    cp(0x44);if(s.f&0x40){setE(0);continue;}
    cp(0x45);if(s.f&0x40)setE(0);
  }
  throw new Error('Unterminated LIST number text');
}
