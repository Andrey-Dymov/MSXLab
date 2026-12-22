// BASIC $6A6D–$6A95 and $6A99–$6A9D. Stops before disk hook $FE4E or error path $6E7D.
// The return from the disk hook and its jump at $6A96–$6A98 are not implemented.
export function getFileChannel(memory, registers) {
  const s = { ...registers };
  for (const [k,max] of [['a',255],['f',255],['hl',65535],['de',65535],['sp',65535]]) {
    if (!Number.isInteger(s[k]) || s[k] < 0 || s[k] > max) throw new RangeError(`${k} out of range`);
  }
  const read = p => memory.read(p & 0xffff);
  const write = (p,v) => memory.write(p & 0xffff, v & 255);
  const word = p => read(p) | (read(p + 1) << 8);
  const parity = v => { v ^= v >>> 4; v ^= v >>> 2; v ^= v >>> 1; return !(v & 1); };
  const or = v => (v & 0xa8) | (v === 0 ? 0x40 : 0) | (parity(v) ? 4 : 0);
  const cp = (a,b) => {const d=a-b;return (d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const addHL = value => {const old=s.hl, sum=old+value; s.hl=sum&65535; s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const push = value => {s.sp=(s.sp-1)&65535;write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;write(s.sp,value);};
  const pop = () => {const value=word(s.sp);s.sp=(s.sp+2)&65535;return value;};
  const finish = () => {s.pc=pop();return s;};
  const channel=s.a;
  s.hl=(s.hl&0xff00)|channel;
  s.a=read(0xf85f);s.f=cp(s.a,channel);
  if (s.a<channel) {s.pc=0x6e7d;return s;}
  s.hl=channel;addHL(s.hl);s.de=s.hl;s.hl=word(0xf860);addHL(s.de);
  s.hl=word(s.hl);s.a=read(0xf87c);
  const inc=(s.a+1)&255;
  s.f=(s.f&1)|(inc&0xa8)|(inc===0?0x40:0)|((s.a&15)===15?0x10:0)|(s.a===0x7f?4:0);
  s.a=inc;
  if (!s.a) return finish();
  s.a=read(s.hl);s.f=or(s.a);
  if (!s.a) return finish();
  push(s.hl);s.de=4;addHL(s.de);s.a=read(s.hl);s.f=cp(s.a,9);
  if (s.a<9) {push(0x6a96);s.pc=0xfe4e;return s;}
  s.hl=pop();s.a=read(s.hl);s.f=or(s.a)|1;return finish();
}
