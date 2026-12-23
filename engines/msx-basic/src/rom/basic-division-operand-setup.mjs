// BASIC $4DB8–$4DC6: prepare both operands for single-precision division.
export function prepareBasicDivisionOperands(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  switch(s.pc){
    case 0x4db8:push(s.hl);[s.de,s.hl]=[s.hl,s.de];push(0x4dbd);s.pc=0x2fcb;break;
    case 0x4dbd:s.hl=pop();push(0x4dc1);s.pc=0x2eb1;break;
    case 0x4dc1:push(0x4dc4);s.pc=0x2fcb;break;
    case 0x4dc4:s.pc=0x3265;break;
    default:throw new RangeError('Unsupported division operand setup entry');
  }
  return s;
}
