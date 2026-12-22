// BASIC $6681–$668D: output one byte or finish. Resume after OUTDO at
// $6686 and after the output-position reset at $668B; machine calls stay external.
export function stepBasicStringOutput(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const incFlags=(v,r)=>(s.f&1)|(r&0xa8)|(r===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);
  const decFlags=(v,r)=>(s.f&1)|(r&0xa8)|(r===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;
  if(s.pc===0x6681){const old=s.de>>>8,next=(old+1)&255;s.de=(next<<8)|(s.de&255);s.f=incFlags(old,next);s.pc=0x6682;}
  if(s.pc===0x6686){
    const d=s.a-13;s.f=(d&0x80)|(13&0x28)|(d===0?0x40:0)|((s.a^13^d)&0x10)|(((s.a^13)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);
    if(s.a===13){push(0x668b);s.pc=0x7331;return s;}
    s.pc=0x668b;
  }
  if(s.pc===0x668b){s.bc=(s.bc+1)&65535;s.pc=0x6682;}
  if(s.pc!==0x6682)throw new RangeError('Unsupported string output entry');
  const old=s.de>>>8,next=(old-1)&255;s.de=(next<<8)|(s.de&255);s.f=decFlags(old,next);
  if(next===0){s.pc=pop();return s;}
  s.a=read(s.bc);push(0x6686);s.pc=0x0018;return s;
}
