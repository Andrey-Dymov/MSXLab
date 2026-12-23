// $636E–$6388: clear 26 trap entries, function-key flags and ONGSBF.
export function clearBasicTraps(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x636e)throw new RangeError('Unsupported trap-clear entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  s.hl=0xfc4c;s.bc=0x1a00|(s.bc&255);s.a=0;s.f=0x44;
  for(let i=0;i<78;i++){write(s.hl,0);s.hl=(s.hl+1)&65535;}s.bc&=255;
  s.hl=0xfbce;s.bc=0x0a00|(s.bc&255);for(let i=0;i<10;i++){write(s.hl,0);s.hl=(s.hl+1)&65535;}s.bc&=255;write(0xfbd8,0);
  s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
}
