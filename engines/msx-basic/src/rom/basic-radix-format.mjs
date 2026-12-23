// BASIC $371A–$3751: FOUTB/FOUTO/FOUTH, formatting the DAC integer.
export function formatBasicRadix(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=b=>{const old=s.a,d=old+b;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((old^b^d)&0x10)|((~(old^b)&(old^s.a)&0x80)?4:0)|(d>255?1:0);};
  const rra=()=>{const a=s.a;s.a=((a>>>1)|((s.f&1)<<7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);};
  const rlca=()=>{const a=s.a;s.a=((a<<1)|(a>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);};
  if([0x371a,0x371e,0x3722].includes(s.pc)){const bits=s.pc===0x371a?1:s.pc===0x371e?3:4;s.bc=(bits<<8)|(s.bc&255);s.pc=0x3724;}
  if(s.pc===0x3724){push(s.bc);push(0x3728);s.pc=0x5439;return s;}
  if(s.pc!==0x3728)throw new RangeError('Unsupported radix formatter entry');
  s.de=0xf7d6;s.a=0;s.f=0x44;write(s.de,0);s.bc=pop();s.bc&=0xff00;
  for(let n=0;n<16;n++){
    push(s.bc);s.de=(s.de-1)&65535;
    let b=s.bc>>>8;
    do {s.f=logic(s.a,0x10);s.a=s.hl>>>8;rra();s.hl=(s.a<<8)|(s.hl&255);s.a=s.hl&255;rra();s.hl=(s.hl&0xff00)|s.a;s.a=s.bc&255;rra();s.bc=(s.bc&0xff00)|s.a;b=(b-1)&255;s.bc=(b<<8)|(s.bc&255);}while(b!==0);
    s.bc=pop();push(s.bc);b=s.bc>>>8;do{rlca();b=(b-1)&255;s.bc=(b<<8)|(s.bc&255);}while(b!==0);
    add(0x30);cp(0x3a);if(!(s.f&1))add(7);write(s.de,s.a);s.bc=pop();s.a=s.hl&255;s.a|=s.hl>>>8;s.f=logic(s.a);
    if(!s.a){[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;}
  }
  throw new Error('Radix conversion exceeded digit limit');
}
