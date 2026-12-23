// PAL MSX1 BIOS music voice end $11B0–$11C3. PSG write at $1102 is an
// external service; STRTMS at $11C4 is a separately modeled continuation.
export function stepBiosPlayVoiceEnd(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  switch(s.pc){
    case 0x11b0:s.a=s.bc>>>8;[s.a,s.f]=add(s.a,8);s.de&=0xff00;push(0x11b8);s.pc=0x1102;return s;
    case 0x11b8:{
      const old=s.bc>>>8,b=(old+1)&255;s.bc=(b<<8)|(s.bc&255);s.f=(s.f&1)|(b&0xa8)|(b===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
      s.hl=0xfb3f;s.a=0;s.f=0x45;
      do{const before=s.a;s.a=((before<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(before>>>7);s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
      s.a&=read(s.hl);s.f=logic(s.a)|0x10;s.a^=read(s.hl);s.f=logic(s.a);write(s.hl,s.a);s.pc=0x11c4;return s;
    }
    default:throw new RangeError('Unsupported BIOS voice end entry');
  }
}
