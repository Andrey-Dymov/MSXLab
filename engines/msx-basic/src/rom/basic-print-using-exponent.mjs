// BASIC $6173–$6191: recognize the four-caret PRINT USING exponent marker.
export function stepBasicPrintUsingExponent(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6173:{push(s.de);s.de=0x6190;push(s.de);s.de=s.hl;cp(0x5e);if(!(s.f&0x40)){s.pc=pop();break;}let match=true;for(let i=0;i<3;i++){cp(read(s.hl));if(!(s.f&0x40)){match=false;break;}s.hl=(s.hl+1)&65535;}if(!match){s.pc=pop();break;}s.a=s.bc>>>8;const a=s.a,b=4,d=a-b,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&1){s.pc=pop();break;}s.de=pop();s.de=pop();s.bc=(s.a<<8)|(s.bc&255);const old=s.de>>>8,n=(old+1)&255;s.de=(n<<8)|(s.de&255);s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.hl=(s.hl+1)&65535;s.pc=(s.f&0x40)?0xd1eb:0x6192;break;}
    case 0x6190:[s.de,s.hl]=[s.hl,s.de];s.de=pop();s.pc=0x6192;break;
    default:throw new RangeError('Unsupported PRINT USING exponent entry');
  }
  return s;
}
