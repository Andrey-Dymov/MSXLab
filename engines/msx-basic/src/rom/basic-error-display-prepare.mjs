// BASIC $4100–$410F. TOTEXT is a machine BIOS operation; resume at $4104.
export function prepareBasicErrorDisplay(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=value=>{s.sp=(s.sp-1)&65535;write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;write(s.sp,value);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4100){push(s.hl);push(0x4104);s.pc=0x00d2;return s;}
  if(s.pc!==0x4104)throw new RangeError('Unsupported error display entry');
  s.hl=pop();s.a=read(s.hl);
  const operand=0x3f,d=s.a-operand;
  s.f=(d&0x80)|(operand&0x28)|(d===0?0x40:0)|((s.a^operand^d)&0x10)|(((s.a^operand)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);
  if(s.a!==operand){s.pc=0x4110;return s;}
  s.hl=pop();s.hl=0x3d75;s.pc=0x40ec;return s;
}
