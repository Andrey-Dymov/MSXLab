// BASIC $541C–$5438: PEEK, POKE and address-expression orchestration.
export function stepBasicPeekPoke(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  switch(s.pc){
    case 0x541c:push(0x541f);s.pc=0x5439;break;
    case 0x541f:s.a=read(s.hl);s.pc=0x4fcf;break;
    case 0x5423:push(0x5426);s.pc=0x542f;break;
    case 0x5426:push(s.de);push(0x5428);s.pc=0x0008;break;
    case 0x5429:push(0x542c);s.pc=0x521c;break;
    case 0x542c:s.de=pop();write(s.de,s.a);s.pc=pop();break;
    case 0x542f:push(0x5432);s.pc=0x4c64;break;
    case 0x5432:push(s.hl);push(0x5436);s.pc=0x5439;break;
    case 0x5436:[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported PEEK/POKE entry');
  }
  return s;
}
