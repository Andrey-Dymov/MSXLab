// BASIC $54F1–$5516: initialise and scan program lines for pointer conversion.
export function scanBasicLinePointers(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x54f1){s.bc=0x411e;push(s.bc);s.pc=0x54f7;}
  if(s.pc===0x54f6){s.a|=0xaf;s.f=logic(s.a);s.pc=0x54f8;}
  if(s.pc===0x54f7){s.a=0;s.f=0x44;s.pc=0x54f8;}
  if(s.pc===0x54f8){write(0xf6a9,s.a);s.hl=read(0xf676)|(read(0xf677)<<8);s.hl=(s.hl-1)&65535;s.pc=0x54ff;}
  if(s.pc===0x54ff){s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.a|=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.pc=0x5508;}
  if(s.pc===0x5508){push(0x5509);s.pc=0x0010;return s;}
  if(s.pc===0x5509){s.f=logic(s.a);if(!s.a){s.pc=0x54ff;return scanBasicLinePointers(memory,s);}s.bc=(s.bc&0xff00)|s.a;s.a=read(0xf6a9);s.f=logic(s.a);s.a=s.bc&255;if(s.f&0x40){s.pc=0x556a;return s;}push(0x5517);s.pc=0xff98;return s;}
  throw new RangeError('Unsupported pointer conversion scan entry');
}
