// $4A64–$4A88: determine whether formatted numeric text fits the output line.
// Cursor reset and newline remain machine/output boundaries.
export function checkBasicPrintLineFit(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4a64 && s.pc!==0x4a86)throw new RangeError('Unsupported PRINT line-fit entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  if(s.pc===0x4a86){if(!(s.f&0x40)){push(0x4a89);s.pc=0x7328;}else s.pc=0x4a89;return s;}
  if(!(s.f&0x40)){s.pc=0x4a89;return s;}s.hl=word(0xf7f8);s.a=read(0xf416);s.f=logical(s.a);
  if(s.a!==0){s.a=read(0xf415);[s.a,s.f]=add(s.a,read(s.hl));s.f=cp(s.a,255);}
  else{s.a=read(0xf3b0);s.bc=(s.a<<8)|(s.bc&255);s.a=read(0xf661);[s.a,s.f]=add(s.a,read(s.hl));const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;s.f=cp(s.a,s.bc>>>8);}
  if(s.f&1){s.pc=0x4a89;return s;}if(s.f&0x40){push(0x4a86);s.pc=0x7331;return s;}push(0x4a89);s.pc=0x7328;return s;
}
