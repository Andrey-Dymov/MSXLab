// BASIC $2C5C–$2C60, $2C53–$2C58 and $2C6A: copy eight ROM/RAM bytes to DAC.
export function copyBasicEightBytesToDac(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2c5c)throw new RangeError('Unsupported DAC copy entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  s.de=0xf7f6;[s.de,s.hl]=[s.hl,s.de];push(0x2c57);s.bc=0x0800|(s.bc&255);
  for(let i=0;i<8;i++){s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}
  if(pop()!==0x2c57)throw new Error('DAC copy changed return address');[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;
}
