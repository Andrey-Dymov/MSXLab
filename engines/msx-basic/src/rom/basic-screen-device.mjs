// BASIC $7196–$71A1 and $71B6–$71C6: GRP/CRT channel handlers.
export function stepBasicScreenDevice(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x7196:s.a=read(0xfcaf);cp(2);if(s.f&1)s.pc=0x475a;else{s.a=s.bc&255;s.pc=0x008d;}break;
    case 0x71b6:push(0x71b9);s.pc=0x72cd;break;
    case 0x71b9:cp(1);s.pc=(s.f&0x40)?0x6e6b:0x71be;break;
    case 0x71be:write(0xf864,s.hl);write(0xf865,s.hl>>>8);write(s.hl,s.de&255);s.pc=pop();break;
    case 0x71c2:s.pc=pop();break;
    case 0x71c3:s.a=s.bc&255;s.pc=0x00a2;break;
    default:throw new RangeError('Unsupported BASIC screen device entry');
  }
  return s;
}
