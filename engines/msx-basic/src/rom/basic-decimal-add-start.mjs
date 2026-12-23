// BASIC $268C–$2696 and $269A–$26D2: prepare decimal operands; yield before shifting ARG.
export function beginBasicDecimalAddition(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x269a&&s.pc!==0x268c)throw new RangeError('Unsupported decimal addition entry');
  const subtract = s.pc===0x268c;
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  s.hl=0xf847;s.a=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}
  if(subtract){s.a^=0x80;write(s.hl,s.a);}
  s.a&=0x7f;s.f=logic(s.a,0x10);s.bc=(s.a<<8)|(s.bc&255);s.de=0xf7f6;s.a=read(s.de);s.f=logic(s.a);if(!s.a){s.pc=0x2f05;return s;}
  s.a&=0x7f;s.f=logic(s.a,0x10);[s.a,s.f]=sub(s.a,s.bc>>>8);
  if(s.f&1){s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;const old=s.a;s.a=(s.a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
    push((s.a<<8)|s.f);push(s.hl);s.bc=(8<<8)|(s.bc&255);do{s.a=read(s.de);s.bc=(s.bc&0xff00)|read(s.hl);write(s.hl,s.a);s.a=s.bc&255;write(s.de,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;
  }
  {const a=s.a;[,s.f]=sub(a,16);s.f=(s.f&~0x28)|(16&0x28);}if(!(s.f&1)){s.pc=pop();return s;}
  push((s.a<<8)|s.f);s.a=0;s.f=0x44;write(0xf7fe,0);write(0xf84f,0);s.hl=0xf848;{const af=pop();s.a=af>>>8;s.f=af&255;}push(0x26d3);s.pc=0x27a3;return s;
}
