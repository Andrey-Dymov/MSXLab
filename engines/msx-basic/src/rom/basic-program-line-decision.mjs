// $41DE–$41F9: choose insertion, replacement, AUTO no-op or undefined-line error.
export function decideBasicProgramLine(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x41de)throw new RangeError('Unsupported program-line decision entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const found=!!(s.f&1);const af=pop();s.a=af>>>8;s.f=af&255;push(af);
  if(!found){
    if(s.f&0x40){if(!(s.f&1)){s.pc=0x481c;return s;}push(s.bc);s.pc=0x4237;return s;}
    s.f=logical(s.a);
  }else{
    if((s.f&0x40)&&(s.f&1)){push(s.bc);s.pc=0x4237;return s;}
    s.f=(s.f&0xc4)|1;
  }
  push(s.bc);push((s.a<<8)|s.f);push(s.hl);push(0x41fa);s.pc=0x54ea;return s;
}
