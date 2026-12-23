// BASIC $500E–$501C: assign an address to a DEF USR table entry.
export function stepBasicDefUsr(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  switch(s.pc){
    case 0x500e:push(0x5011);s.pc=0x4ff4;break;
    case 0x5011:push(s.de);push(0x5013);s.pc=0x0008;break;
    case 0x5014:push(0x5017);s.pc=0x542f;break;
    case 0x5017:{const w=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=pop();s.pc=pop();break;}
    default:throw new RangeError('Unsupported DEF USR entry');
  }
  return s;
}
