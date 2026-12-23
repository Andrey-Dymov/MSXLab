// BASIC $55DB–$55F7: prepare and dispatch the expansion CALL handler.
// Machine-owned slot access and CALSLT remain explicit boundaries.
export function stepBasicCallHandler(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  for(const name of ['ix','iy'])if(s[name]!==undefined&&(!Number.isInteger(s[name])||s[name]<0||s[name]>65535))throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x55db){push(s.bc);push(s.de);push(s.hl);push(0x55e1);s.pc=0x7e2a;return s;}
  if(s.pc===0x55e1){push((s.a<<8)|s.f);s.bc=(s.bc&0xff00)|s.a;s.hl=(s.hl&0xff00)|4;push(0x55e8);s.pc=0x7e1a;return s;}
  if(s.pc===0x55e8){push(s.de);s.ix=pop();s.iy=pop();s.hl=pop();s.hl=(s.hl-1)&65535;push(0x55f0);s.pc=0x0010;return s;}
  if(s.pc===0x55f0){push(0x55f3);s.pc=0x001c;return s;}
  if(s.pc===0x55f3){s.de=pop();s.bc=pop();s.pc=(s.f&1)?0x55d5:pop();return s;}
  throw new RangeError('Unsupported CALL handler entry');
}
