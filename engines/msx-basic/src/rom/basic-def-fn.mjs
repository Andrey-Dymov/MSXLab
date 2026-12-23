// BASIC $5024–$503C, $503E–$503F: store DEF FN and scan parameters.
export function stepBasicDefFn(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x5024){push(0x5027);s.pc=0x5193;return s;}
  if(s.pc===0x5027){[s.de,s.hl]=[s.hl,s.de];write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);[s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl);cp(0x28);if(!(s.f&0x40)){s.pc=0x485b;return s;}push(0x5033);s.pc=0x0010;return s;}
  if(s.pc===0x5033){push(0x5036);s.pc=0x5ea4;return s;}
  if(s.pc===0x5036){s.a=read(s.hl);cp(0x29);if(s.f&0x40){s.pc=0x485b;return s;}push(0x503d);s.pc=0x0008;return s;}
  if(s.pc===0x503e){s.pc=0x5033;return s;}
  throw new RangeError('Unsupported DEF FN entry');
}
