// BASIC $400B–$4015: evaluate address and byte arguments for OUT/WAIT.
export function stepBasicPortArguments(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x400b:call(0x542f,0x400e);break;
    case 0x400e:push(s.de);call(0x0008,0x4010);break;
    case 0x4011:call(0x521c,0x4014);break;
    case 0x4014:s.bc=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC port argument entry');
  }
  return s;
}
