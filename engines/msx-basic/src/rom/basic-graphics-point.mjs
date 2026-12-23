// BASIC $5803–$584C: POINT, preserving graphics position around video BIOS calls.
export function stepBasicPoint(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x5803){push(0x5804);s.pc=0x0010;return s;}
  if(s.pc===0x5804){push(s.hl);push(0x5808);s.pc=0x0114;return s;}
  if(s.pc===0x5808){s.de=pop();push(s.hl);push((s.a<<8)|s.f);for(const p of [0xfcb5,0xfcb3,0xfcb9,0xfcb7]){s.hl=word(p);push(s.hl);}[s.de,s.hl]=[s.hl,s.de];push(0x581f);s.pc=0x57ab;return s;}
  if(s.pc===0x581f){push(s.hl);push(0x5823);s.pc=0x010e;return s;}
  if(s.pc===0x5823){s.hl=0xffff;if(!(s.f&1))s.pc=0x5831;else{push(0x582b);s.pc=0x0111;return s;}}
  if(s.pc===0x582b){push(0x582e);s.pc=0x011d;return s;}
  if(s.pc===0x582e){s.hl=s.a;s.pc=0x5831;}
  if(s.pc===0x5831){push(0x5834);s.pc=0x2f99;return s;}
  if(s.pc===0x5834){s.de=pop();for(const p of [0xfcb7,0xfcb9,0xfcb3,0xfcb5]){s.hl=pop();setword(p,s.hl);}const af=pop();s.a=af>>>8;s.f=af&255;s.hl=pop();push(s.de);push(0x584b);s.pc=0x0117;return s;}
  if(s.pc===0x584b){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported POINT entry');
}
