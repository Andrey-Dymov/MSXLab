// BASIC $584D–$5870, $59BC–$59C4: choose graphics colour and check screen mode.
export function stepBasicGraphicsColour(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x584d){s.a=read(0xf3e9);s.pc=0x5850;}
  if(s.pc===0x5850){push(s.bc);push(s.de);s.de=(s.de&0xff00)|s.a;push(0x5856);s.pc=0x59bc;return s;}
  if(s.pc===0x5856){s.hl=(s.hl-1)&65535;push(0x5858);s.pc=0x0010;return s;}
  if(s.pc===0x5858){if(s.f&0x40)s.pc=0x5863;else{push(0x585b);s.pc=0x0008;return s;}}
  if(s.pc===0x585c){cp(0x2c);if(s.f&0x40)s.pc=0x5863;else{push(0x5863);s.pc=0x521c;return s;}}
  if(s.pc===0x5863){s.a=s.de&255;push(s.hl);push(0x5868);s.pc=0x011a;return s;}
  if(s.pc===0x5868){if(s.f&1){s.pc=0x475a;return s;}s.hl=pop();s.de=pop();s.bc=pop();s.pc=0x466a;return s;}
  if(s.pc===0x59bc){s.a=read(0xfcaf);cp(2);s.pc=(s.f&0x80)?0x475a:pop();return s;}
  throw new RangeError('Unsupported graphics colour entry');
}
