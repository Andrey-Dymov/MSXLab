// BASIC $2EEF–$2F20: select numeric DAC/ARG addresses and copy bytes.
// Address selection yields to the routine whose address was pushed in DE.
export function stepBasicCopyNumericValue(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x2eef){s.de=0xf847;s.pc=0x2ef2;}
  if(s.pc===0x2ef2){[s.de,s.hl]=[s.hl,s.de];s.pc=0x2ef3;}
  if(s.pc===0x2ef3){s.a=read(0xf663);s.bc=(s.a<<8)|(s.bc&255);s.pc=0x2ef7;}
  if(s.pc===0x2ef7||s.pc===0x2efe){const direction=s.pc===0x2ef7?1:-1;let b=s.bc>>>8;do{s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+direction)&65535;s.hl=(s.hl+direction)&65535;b=(b-1)&255;}while(b!==0);s.bc&=255;s.pc=pop();return s;}
  if(s.pc===0x2f05){s.hl=0xf847;s.pc=0x2f08;}
  if(s.pc===0x2f08){s.de=0x2ef2;s.pc=0x2f13;}
  if(s.pc===0x2f0d){s.hl=0xf847;s.pc=0x2f10;}
  if(s.pc===0x2f10){s.de=0x2ef3;s.pc=0x2f13;}
  if(s.pc===0x2f13){push(s.de);s.de=0xf7f6;s.a=read(0xf663);const d=s.a-4;s.f=(d&0x80)|(4&0x28)|(d===0?0x40:0)|((s.a^4^d)&0x10)|(((s.a^4)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);if(s.f&1)s.de=0xf7f8;s.pc=pop();return s;}
  throw new RangeError('Unsupported numeric copy entry');
}
