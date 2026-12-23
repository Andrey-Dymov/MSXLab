// BASIC FOR frame search $3FE2–$4000. RST DCOMPR remains a BIOS boundary.
const FOR_TOKEN=0x82, FRAME_REMAINDER=22;
export function stepBasicFindForFrame(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  switch(s.pc){
    case 0x3fe2:s.hl=4;add16(s.sp);s.pc=0x3fe6;break;
    case 0x3fe6:s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(FOR_TOKEN);if(!(s.f&0x40)){s.pc=pop();break;}s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;push(s.hl);s.hl=s.bc;s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);[s.de,s.hl]=[s.hl,s.de];if(s.f&0x40)s.pc=0x3ff9;else{[s.de,s.hl]=[s.hl,s.de];call(0x0020,0x3ff9);}break;
    case 0x3ff9:s.bc=FRAME_REMAINDER;s.hl=pop();if(s.f&0x40)s.pc=pop();else{add16(s.bc);s.pc=0x3fe6;}break;
    default:throw new RangeError('Unsupported BASIC FOR frame search entry');
  }
  return s;
}
