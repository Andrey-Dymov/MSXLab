// BASIC $4CFD–$4D07, $4CDD–$4CE3: prepare integer logical operand.
export function prepareBasicLogicalOperand(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x4cfd){push(s.de);push(0x4d01);s.pc=0x2f8a;return s;}
  if(s.pc===0x4d01){s.de=pop();push(s.hl);s.bc=0x4f78;s.pc=0x4cdd;}
  if(s.pc===0x4cdd){push(s.bc);s.hl=read(0xf69d)|(read(0xf69e)<<8);s.pc=0x4c67;return s;}
  throw new RangeError('Unsupported logical operand setup entry');
}
