// BASIC $6424–$6438: resume a stopped program and enable tracing.
export function stepBasicContTron(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  switch(s.pc){
    case 0x6424:s.hl=word(0xf6c0);s.a=(s.hl>>>8)|(s.hl&255);{let p=s.a;p^=p>>>4;p^=p>>>2;p^=p>>>1;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(!(p&1)?4:0);}s.de=17;if(!s.a){s.pc=0x406f;break;}s.de=word(0xf6be);write(0xf41c,s.de);write(0xf41d,s.de>>>8);s.pc=pop();break;
    case 0x6438:s.a=0xaf;write(0xf7c4,s.a);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC CONT/TRON entry');
  }
  return s;
}
