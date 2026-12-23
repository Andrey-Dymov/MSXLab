// BASIC $26E6–$26F6: normalize a same-sign mantissa carry before rounding.
export function finishBasicDecimalMantissaAdd(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x26e6){if(!(s.f&1)){s.pc=0x273c;return s;}[s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl);const before=s.a,after=(before+1)&255;write(s.hl,after);s.f=(s.f&1)|(after&0xa8)|(after===0?0x40:0)|((before&15)===15?0x10:0)|(before===0x7f?4:0);s.a^=after;s.f=logic(s.a);if(s.f&0x80){s.pc=0x4067;return s;}push(0x26f3);s.pc=0x27db;return s;}
  if(s.pc===0x26f3){write(s.hl,read(s.hl)|0x10);s.pc=0x273c;return s;}
  throw new RangeError('Unsupported decimal addition finish entry');
}
