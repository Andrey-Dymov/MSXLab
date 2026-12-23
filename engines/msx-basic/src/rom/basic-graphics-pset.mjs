// BASIC $57E5–$5802: PSET/PRESET orchestration; video BIOS calls are boundaries.
export function stepBasicPset(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x57e5){s.a=read(0xf3ea);s.pc=0x57ed;}
  if(s.pc===0x57ea){s.a=read(0xf3e9);s.pc=0x57ed;}
  if(s.pc===0x57ed){push((s.a<<8)|s.f);push(0x57f1);s.pc=0x57ab;return s;}
  if(s.pc===0x57f1){const af=pop();s.a=af>>>8;s.f=af&255;push(0x57f5);s.pc=0x5850;return s;}
  if(s.pc===0x57f5){push(s.hl);push(0x57f9);s.pc=0x010e;return s;}
  if(s.pc===0x57f9){if(!(s.f&1))s.pc=0x5801;else{push(0x57fe);s.pc=0x0111;return s;}}
  if(s.pc===0x57fe){push(0x5801);s.pc=0x0120;return s;}
  if(s.pc===0x5801){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported PSET entry');
}
