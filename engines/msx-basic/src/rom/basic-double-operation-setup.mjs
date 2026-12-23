// BASIC $4D60–$4D78: prepare operands for double-precision operations.
export function prepareBasicDoubleOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const word=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  switch(s.pc){
    case 0x4d60:push(0x4d63);s.pc=0x303a;break;
    case 0x4d63:push(0x4d66);s.pc=0x2f0d;break;
    case 0x4d66:s.hl=pop();word(0xf7fa,s.hl);s.hl=pop();word(0xf7fc,s.hl);s.pc=0x4d6e;
    case 0x4d6e:s.bc=pop();s.de=pop();push(0x4d73);s.pc=0x2ec1;break;
    case 0x4d73:push(0x4d76);s.pc=0x303a;break;
    case 0x4d76:s.hl=0x3d51;s.pc=0x4d79;break;
    default:throw new RangeError('Unsupported double operation setup entry');
  }
  return s;
}
