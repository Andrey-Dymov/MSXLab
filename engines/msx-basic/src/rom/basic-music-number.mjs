// BASIC $5719–$5759: parse an optional sign and decimal music parameter.
export function stepBasicMusicNumber(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=()=>{const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x5719){push(0x571c);s.pc=0x56e8;return s;}
  if(s.pc===0x571c){cp(0x3d);if(s.f&0x40){s.pc=0x577a;return s;}cp(0x2b);if(s.f&0x40){s.pc=0x5719;return s;}cp(0x2d);if(s.f&0x40){s.de=0x5795;push(s.de);s.pc=0x5719;return s;}s.pc=0x572f;}
  if(s.pc===0x572f){s.de=0;s.pc=0x5732;}
  if(s.pc===0x5732){cp(0x2c);if(s.f&0x40){s.pc=0x570b;return s;}cp(0x3b);if(s.f&0x40){s.pc=pop();return s;}cp(0x3a);if(!(s.f&1)){s.pc=0x570b;return s;}cp(0x30);if(s.f&1){s.pc=0x570b;return s;}s.hl=0;s.bc=0x0a00|(s.bc&255);for(let i=0;i<10;i++){add();if(s.f&1){s.pc=0x5773;return s;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}const a=s.a,d=a-0x30,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^0x30^d)&0x10)|(((a^0x30)&(a^v)&0x80)?4:0)|2|(d<0?1:0);s.de=s.a;add();if(s.f&1){s.pc=0x5773;return s;}[s.de,s.hl]=[s.hl,s.de];push(0x5757);s.pc=0x56ee;return s;}
  if(s.pc===0x5757){s.pc=(s.f&0x40)?pop():0x5732;return s;}
  throw new RangeError('Unsupported music number entry');
}
