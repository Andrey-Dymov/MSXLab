// BASIC $345D–$34A0: suppress leading zeroes and apply formatting flags.
export function trimBasicFormattedNumber(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|0x10;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x345d){s.hl=0xf7c6;s.bc=(read(s.hl)<<8)|0x20;s.a=read(0xf69d);s.de=(s.de&0xff00)|s.a;s.a&=0x20;s.f=logical(s.a);if(s.a!==0){s.a=s.bc>>>8;cp(s.bc&255);s.bc=(s.bc&0xff00)|0x2a;if(s.f&0x40){s.a=s.de&255;s.a&=4;s.f=logical(s.a);if(!s.a)s.bc=((s.bc&255)<<8)|(s.bc&255);}}s.pc=0x3477;}
  if(s.pc===0x3477){write(s.hl,s.bc&255);push(0x3479);s.pc=0x0010;return s;}
  if(s.pc===0x3479){if(s.f&0x40)s.pc=0x348f;else{cp(0x45);if(s.f&0x40)s.pc=0x348f;else{cp(0x44);if(s.f&0x40)s.pc=0x348f;else{cp(0x30);if(s.f&0x40)s.pc=0x3477;else{cp(0x2c);if(s.f&0x40)s.pc=0x3477;else{cp(0x2e);s.pc=(s.f&0x40)?0x348f:0x3492;}}}}}}
  if(s.pc===0x348f){s.hl=(s.hl-1)&65535;write(s.hl,0x30);s.pc=0x3492;}
  if(s.pc===0x3492){s.a=s.de&255;s.a&=0x10;s.f=logical(s.a);if(s.a){s.hl=(s.hl-1)&65535;write(s.hl,0x24);}s.pc=0x349a;}
  if(s.pc===0x349a){s.a=s.de&255;s.a&=4;s.f=logical(s.a);if(!s.a){s.hl=(s.hl-1)&65535;write(s.hl,s.bc>>>8);}s.pc=pop();return s;}
  if(s.pc===0x3477)return trimBasicFormattedNumber(memory,s);
  throw new RangeError('Unsupported number trim entry');
}
