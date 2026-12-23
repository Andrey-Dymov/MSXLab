// BASIC $5189–$51A0: byte copy loop and direct-mode check.
export function stepBasicCopyAndDirectCheck(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x5189||s.pc===0x518e){
    let copy=s.pc===0x5189;
    for(let i=0;i<65537;i++){
      if(copy){s.a=read(s.de);write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;s.bc=(s.bc-1)&65535;}
      s.a=(s.bc>>>8)|(s.bc&255);s.f=logical(s.a);if(s.a===0){s.pc=pop();return s;}copy=true;
    }
    throw new Error('BASIC copy exceeded 64 KiB');
  }
  if(s.pc===0x5193){push(s.hl);s.hl=read(0xf41c)|(read(0xf41d)<<8);s.hl=(s.hl+1)&65535;s.a=(s.hl>>>8)|(s.hl&255);s.f=logical(s.a);s.hl=pop();if(s.a){s.pc=pop();return s;}s.de=(s.de&0xff00)|12;s.pc=0x406f;return s;}
  throw new RangeError('Unsupported copy/direct-check entry');
}
