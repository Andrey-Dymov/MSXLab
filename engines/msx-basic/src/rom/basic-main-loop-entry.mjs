// BASIC $4134–$4172. Service calls return control to the environment;
// resume at their return address with the state produced by that service.
export function stepBasicMainLoopEntry(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4134){push(0x4137);s.pc=0xff0c;return s;}
  if(s.pc===0x4137){
    s.hl=0xffff;setWord(0xf41c,s.hl);s.hl=0xf40f;setWord(0xf6af,s.hl);s.a=read(0xf6aa);
    let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);
    if(s.a===0)s.pc=0x415f;else{s.hl=word(0xf6ab);push(s.hl);push(0x4150);s.pc=0x3412;return s;}
  }
  if(s.pc===0x4150){s.de=pop();push(s.de);push(0x4155);s.pc=0x4295;return s;}
  if(s.pc===0x4155){s.a=(s.f&1)?0x2a:0x20;push(0x415c);s.pc=0x0018;return s;}
  if(s.pc===0x415c){write(0xf6aa,s.a);s.pc=0x415f;}
  if(s.pc===0x415f){push(0x4162);s.pc=0x014a;return s;}
  if(s.pc===0x4162){if(!(s.f&0x40))s.pc=0x4170;else{push(0x4167);s.pc=0x00ae;return s;}}
  if(s.pc===0x4167){if(!(s.f&1)){s.pc=0x4173;return s;}s.a=0;s.f=0x44;write(0xf6aa,0);s.pc=0x4134;return s;}
  if(s.pc===0x4170){push(0x4173);s.pc=0x7374;return s;}
  throw new RangeError('Unsupported BASIC main loop entry');
}
