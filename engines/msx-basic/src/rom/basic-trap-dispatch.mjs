// BASIC $6389–$63C8: find a pending event and enter its BASIC handler.
export function stepBasicTrapDispatch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6389:s.a=read(0xf6bb);s.f=logic(s.a);if(s.a){s.pc=pop();break;}push(s.hl);s.hl=word(0xf41c);s.a=(s.hl>>>8)&(s.hl&255);s.f=logic(s.a)|0x10;{const a=s.a;s.a=(a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);}if(s.f&0x40){s.pc=0x63a6;break;}s.hl=0xfc4c;s.bc=0x1a00|(s.bc&255);s.pc=0x639c;break;
    case 0x639c:s.a=read(s.hl);cp(5);s.pc=(s.f&0x40)?0x63a8:0x63a1;break;
    case 0x63a1:s.hl=(s.hl+3)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);s.pc=(s.bc>>>8)?0x639c:0x63a6;break;
    case 0x63a8:push(s.bc);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl-2)&65535;s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);s.bc=pop();if(!s.a){s.pc=0x63a1;break;}push(s.de);push(s.hl);call(0x6358,0x63b9);break;
    case 0x63b9:call(0x6331,0x63bc);break;
    case 0x63bc:s.bc=(s.bc&0xff00)|3;call(0x625e,0x63c1);break;
    case 0x63c1:s.bc=pop();s.de=pop();s.hl=pop();{const top=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=top;}s.hl=pop();s.pc=0x47cf;break;
    default:throw new RangeError('Unsupported BASIC trap dispatch entry');
  }
  return s;
}
