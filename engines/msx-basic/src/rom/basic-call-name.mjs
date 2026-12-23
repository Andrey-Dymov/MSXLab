// BASIC $55A7–$55DA: collect a CALL name and locate an expansion handler.
export function scanBasicCallName(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x55a7){push(0x55a8);s.pc=0x0010;return s;}
  if(s.pc===0x55a8){s.de=0xfd89;s.bc=0x0f00|(s.bc&255);s.pc=0x55ad;}
  if(s.pc===0x55ad){for(let n=0;n<256;n++){s.a=read(s.hl);s.f=logic(s.a,0x10);if(!s.a)break;cp(0x3a);if(s.f&0x40)break;cp(0x28);if(s.f&0x40)break;write(s.de,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(!b)break;}s.pc=0x55be;}
  if(s.pc===0x55be){s.a=s.bc>>>8;cp(15);if(s.f&0x40){s.pc=0x4055;return s;}s.pc=0x55c3;}
  if(s.pc===0x55c3){let done=false;for(let n=0;n<65536;n++){s.a=0;s.f=0x44;write(s.de,0);s.de=(s.de-1)&65535;s.a=read(s.de);cp(0x20);if(!(s.f&0x40)){done=true;break;}}if(!done)throw new Error('CALL name trim exceeded memory size');s.bc=0x4000|(s.bc&255);s.de=0xfcc9;s.pc=0x55d0;}
  for(let n=0;n<256;n++){
    if(s.pc===0x55d0){s.a=read(s.de);s.pc=0x55d1;}
    if(s.pc===0x55d1){s.a&=0x20;s.f=logic(s.a,0x10);if(s.a){s.pc=0x55db;return s;}s.pc=0x55d5;}
    if(s.pc===0x55d5){s.de=(s.de+1)&65535;const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(!b){s.pc=0x4055;return s;}s.pc=0x55d0;}
  }
  throw new Error('CALL slot scan exceeded limit');
}
