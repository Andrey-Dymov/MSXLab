// BASIC $4DA4–$4DB7: preserve one single value while converting the other.
export function prepareBasicMixedOperands(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const word=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  switch(s.pc){
    case 0x4da4:s.hl=pop();push(0x4da8);s.pc=0x2eb1;break;
    case 0x4da8:push(0x4dab);s.pc=0x2fcb;break;
    case 0x4dab:push(0x4dae);s.pc=0x2ecc;break;
    case 0x4dae:s.hl=pop();word(0xf7f6,s.hl);s.hl=pop();word(0xf7f8,s.hl);s.pc=0x4d9f;break;
    default:throw new RangeError('Unsupported mixed operand setup entry');
  }
  return s;
}
