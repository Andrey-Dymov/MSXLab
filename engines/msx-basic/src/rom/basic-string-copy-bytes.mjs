// BASIC $67C7–$67CF: copy L bytes from BC to DE and return.
export function copyBasicStringBytes(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x67c7&&s.pc!==0x67c8)throw new RangeError('Unsupported string-copy entry');
  let l=s.hl&255;
  if(s.pc===0x67c7){const old=l;l=(l+1)&255;s.f=(s.f&1)|(l&0xa8)|(l===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}
  for(let i=0;i<256;i++){const old=l;l=(l-1)&255;s.f=(s.f&1)|(l&0xa8)|(l===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;s.hl=(s.hl&0xff00)|l;if(l===0){s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;}s.a=memory.read(s.bc);memory.write(s.de,s.a);s.bc=(s.bc+1)&65535;s.de=(s.de+1)&65535;}
  throw new Error('BASIC string copy exceeded 255 bytes');
}
