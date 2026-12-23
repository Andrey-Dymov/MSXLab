// BASIC $27A3–$27E5: shift an eight-byte decimal mantissa.
export function shiftBasicDecimalRight(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x27a3,0x27db,0x27de].includes(s.pc))throw new RangeError('Unsupported decimal shift entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const addHL=v=>{const x=s.hl,d=x+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&4095)+(v&4095)>4095)?0x10:0)|(d>65535?1:0);};
  if(s.pc===0x27db)s.hl=0xf7f7;
  if(s.pc===0x27db||s.pc===0x27de){s.a=8;return shiftNibbles();}
  s.f=logic(s.a);const old=s.a;s.a>>>=1;s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);push((s.a<<8)|s.f);s.f=logic(s.a);
  if(s.a===0){const af=pop();s.a=af>>>8;s.f=af&255;if(!(s.f&1)){s.pc=pop();return s;}s.a=8;return shiftNibbles();}
  push((s.a<<8)|s.f);s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;{const v=s.a;s.a=(v+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);}
  s.bc=0xff00|s.a;s.de=7;addHL(s.de);s.de=s.hl;addHL(s.bc);s.a=8;[s.a,s.f]=add(s.a,s.bc&255);s.bc=(s.bc&0xff00)|s.a;push(s.bc);s.bc&=255;
  do{write(s.de,read(s.hl));s.de=(s.de-1)&65535;s.hl=(s.hl-1)&65535;s.bc=(s.bc-1)&65535;}while(s.bc!==0);
  s.bc=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;push(s.de);s.bc=(s.a<<8)|(s.bc&255);s.a=0;s.f=0x44;
  do{write(s.hl,0);s.hl=(s.hl+1)&65535;s.bc=(((((s.bc>>>8)-1)&255)<<8)|(s.bc&255));}while(s.bc>>>8);
  s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}if(!(s.f&1)){s.pc=pop();return s;}s.a=s.bc&255;return shiftNibbles();
  function shiftNibbles(){push(s.hl);push(s.bc);s.bc=(s.a<<8)|(s.bc&255);s.a=0;s.f=0x44;do{const v=read(s.hl),oldA=s.a;s.a=(oldA&0xf0)|(v&15);write(s.hl,(v>>>4)|((oldA&15)<<4));s.f=(s.f&1)|logic(s.a);s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);s.bc=pop();s.hl=pop();s.pc=pop();return s;}
}
