// BASIC $26FA–$273B and $2797–$27A2: normalize a decimal DAC after subtraction.
export function normalizeBasicDecimal(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const decC=()=>{const old=s.bc&255,v=(old-1)&255;s.bc=(s.bc&0xff00)|v;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;};
  if(s.pc===0x2797||s.pc===0x279a){if(s.pc===0x2797)s.hl=0xf7fe;shift();return s;}
  if(s.pc!==0x26fa)throw new RangeError('Unsupported decimal normalization entry');
  s.hl=0xf7f7;s.bc=0x0800;
  do{s.a=read(s.hl);s.f=logic(s.a);if(s.a!==0)break;s.hl=(s.hl+1)&65535;decC();decC();s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x2e7d;return s;}}while(true);
  s.a&=0xf0;s.f=logic(s.a)|0x10;
  if(s.a===0){push(s.hl);push(0x2714);s.hl=0xf7fe;shift();if(s.pc!==0x2714)throw new Error('Decimal shift return changed');s.hl=pop();decC();}
  s.a=8;[s.a,s.f]=sub(s.a,s.bc>>>8);
  if(!(s.f&0x40)){
    push((s.a<<8)|s.f);push(s.bc);s.bc=(s.bc&0xff00)|(s.bc>>>8);s.de=0xf7f7;s.bc&=255;
    do{const v=read(s.hl);write(s.de,v);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;s.bc=(s.bc-1)&65535;}while(s.bc!==0);
    s.bc=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}s.bc=(s.a<<8)|(s.bc&255);s.a=0;s.f=0x44;
    do{write(s.de,0);s.de=(s.de+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  }
  s.a=s.bc&255;s.f=logic(s.a);if(s.f&0x40){s.pc=0x273c;return s;}
  s.hl=0xf7f6;s.bc=(read(s.hl)<<8)|(s.bc&255);[s.a,s.f]=add(s.a,read(s.hl));write(s.hl,s.a);s.a^=s.bc>>>8;s.f=logic(s.a);if(s.f&0x80){s.pc=0x4067;return s;}if(s.f&0x40){s.pc=pop();return s;}s.pc=0x273c;return s;
  function shift(){push(s.bc);s.a=0;s.f=0x44;do{const m=read(s.hl),old=s.a;s.a=(old&0xf0)|(m>>>4);write(s.hl,((m<<4)|(old&15))&255);s.f=(s.f&1)|logic(s.a);s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);s.bc=pop();s.pc=pop();}
}
