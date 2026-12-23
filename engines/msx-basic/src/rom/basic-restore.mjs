// BASIC $63C9–$63E2: RESTORE DATA pointer, optionally at a line number.
export function stepBasicRestore(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x63c9:[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf676);if(s.f&0x40){s.pc=0x63dd;break;}[s.de,s.hl]=[s.hl,s.de];call(0x4769,0x63d3);break;
    case 0x63d3:push(s.hl);call(0x4295,0x63d7);break;
    case 0x63d7:s.hl=s.bc;s.de=pop();s.pc=(s.f&1)?0x63dd:0x481c;break;
    case 0x63dd:s.hl=(s.hl-1)&65535;s.pc=0x63de;break;
    case 0x63de:write(0xf6c8,s.hl);write(0xf6c9,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC RESTORE entry');
  }
  return s;
}
