// BASIC $5555–$5559 and $556A–$5582: turn a stored pointer back into a line number.
export function replaceBasicLinePointer(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x5555){s.hl=pop();s.pc=0x5556;}
  if(s.pc===0x5556){s.de=pop();s.hl=(s.hl-1)&65535;s.pc=0x5558;}
  if(s.pc===0x5558){s.pc=0x5508;return s;}
  if(s.pc===0x556a){cp(0x0d);if(!(s.f&0x40)){s.pc=0x5508;return s;}push(s.de);push(0x5572);s.pc=0x4771;return s;}
  if(s.pc===0x5572){push(s.hl);[s.de,s.hl]=[s.hl,s.de];s.hl=(s.hl+3)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.a=0x0e;s.pc=0x557c;}
  if(s.pc===0x557c){s.hl=0x5555;push(s.hl);s.hl=read(0xf666)|(read(0xf667)<<8);s.pc=0x5583;return s;}
  throw new RangeError('Unsupported pointer replacement entry');
}
