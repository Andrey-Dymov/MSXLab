// $2C24–$2C2B, $2C6A–$2C6E and $2EF7–$2EFD: copy the ROM seed to RNDX.
export function initializeBasicRandom(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2c24)throw new RangeError('Unsupported random initialization entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  s.de=0x2d01;s.hl=0xf857;s.bc=0x0800|(s.bc&255);
  for(let i=0;i<8;i++){s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}
  s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
}
