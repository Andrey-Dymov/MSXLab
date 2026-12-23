// BASIC $579C–$57E4: parse and apply absolute/STEP coordinate pairs.
export function stepBasicGraphicsCoordinates(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x579c){s.a=read(s.hl);cp(0x40);if(s.f&0x40){push(0x57a2);s.pc=0x4666;return s;}s.pc=0x57a2;}
  if(s.pc===0x57a2){s.bc=0;s.de=0;cp(0xf2);if(s.f&0x40)s.pc=0x57c1;else s.pc=0x57ab;}
  if(s.pc===0x57ab){s.a=read(s.hl);cp(0xdc);push((s.a<<8)|s.f);if(s.f&0x40){push(0x57b2);s.pc=0x4666;return s;}s.pc=0x57b2;}
  if(s.pc===0x57b2){push(0x57b3);s.pc=0x0008;return s;}
  if(s.pc===0x57b4){push(0x57b7);s.pc=0x520f;return s;}
  if(s.pc===0x57b7){push(s.de);push(0x57b9);s.pc=0x0008;return s;}
  if(s.pc===0x57ba){push(0x57bd);s.pc=0x520f;return s;}
  if(s.pc===0x57bd){push(0x57be);s.pc=0x0008;return s;}
  if(s.pc===0x57bf){s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x57c1;}
  if(s.pc===0x57c1){push(s.hl);s.hl=word(0xfcb7);if(!(s.f&0x40))s.hl=0;add(s.bc);setword(0xfcb7,s.hl);setword(0xfcb3,s.hl);s.bc=s.hl;s.hl=word(0xfcb9);if(!(s.f&0x40))s.hl=0;add(s.de);setword(0xfcb9,s.hl);setword(0xfcb5,s.hl);[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported graphics coordinate entry');
}
