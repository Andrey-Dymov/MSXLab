// BASIC $569F–$56E7: select a music command and dispatch its handler.
export function stepBasicMusicDispatch(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=()=>{const a=s.a,d=a+a;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^a^d)&0x10)|((~(a^a)&(a^s.a)&0x80)?4:0)|(d>255?1:0);};
  if(s.pc===0x569f){write(0xfb3c,s.hl);write(0xfb3d,s.hl>>>8);s.pc=0x56a2;}
  if(s.pc===0x56a2){push(0x56a5);s.pc=0x56ee;return s;}
  if(s.pc===0x56a5){if(s.f&0x40){s.pc=0x568c;return s;}add();s.bc=(s.bc&0xff00)|s.a;s.hl=read(0xf956)|(read(0xf957)<<8);s.pc=0x56ac;return s;}
  if(s.pc===0x56ac){s.a=read(s.hl);add();s.pc=0x56ae;}
  if(s.pc===0x56ae){if(s.f&0x40){push(0x56b1);s.pc=0x475a;return s;}s.pc=0x56b1;}
  if(s.pc===0x56b1){cp(s.bc&255);if(!(s.f&0x40)){s.hl=(s.hl+3)&65535;s.pc=0x56ac;return s;}s.pc=0x56b9;}
  if(s.pc===0x56b9){s.bc=0x56a2;push(s.bc);s.a=read(s.hl);s.bc=(s.bc&0xff00)|s.a;add();if(s.f&1){s.f=logic(s.a);const a=s.a;s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);s.bc=(s.bc&0xff00)|s.a;push(s.bc);push(s.hl);push(0x56ca);s.pc=0x56ee;return s;}s.pc=0x56e2;}
  if(s.pc===0x56ca){s.de=1;if(s.f&0x40)s.pc=0x56df;else{push(0x56d3);s.pc=0x64a8;return s;}}
  if(s.pc===0x56d3){if(!(s.f&1)){s.pc=0x56dc;return s;}else{push(0x56d9);s.pc=0x571c;return s;}}
  if(s.pc===0x56d9){s.f=(s.f&0xc4)|1;s.pc=0x56e0;}
  if(s.pc===0x56dc){push(0x56df);s.pc=0x570b;return s;}
  if(s.pc===0x56df){s.f=logic(s.a);s.pc=0x56e0;}
  if(s.pc===0x56e0){s.hl=pop();s.bc=pop();s.pc=0x56e2;}
  if(s.pc===0x56e2){s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.pc=s.hl;return s;}
  throw new RangeError('Unsupported music dispatch entry');
}
