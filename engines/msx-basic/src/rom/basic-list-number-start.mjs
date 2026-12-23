// BASIC $5361–$537D: decode a numeric token and select its text conversion.
export function beginBasicListNumber(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 65535], ['sp', 65535], ['hl', 65535], ['bc', 65535], ['de', 65535], ['a', 255], ['f', 255]])
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535), write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x5361){s.hl=(s.hl-1)&65535;push(0x5363);s.pc=0x0010;return s;}
  if(s.pc===0x5363){push(s.de);push(s.bc);push((s.a<<8)|s.f);push(0x5369);s.pc=0x46e8;return s;}
  if(s.pc===0x5369){const af=pop();s.a=af>>>8;s.f=af&255;s.bc=0x537e;push(s.bc);cp(0x0b);if(s.f&0x40){s.pc=0x371e;return s;}cp(0x0c);if(s.f&0x40){s.pc=0x3722;return s;}s.hl=read(0xf66a)|(read(0xf66b)<<8);s.pc=0x3425;return s;}
  throw new RangeError('Unsupported LIST number start entry');
}
