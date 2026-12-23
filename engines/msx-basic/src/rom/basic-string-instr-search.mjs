// BASIC $6928–$6948: prepare INSTR search or return early.
export function stepBasicStringInstrSearch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6928:{s.de=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.bc=(s.a<<8)|(s.bc&255);s.a=dec(s.a);s.bc=(s.bc&0xff00)|s.a;[,s.f]=sub(s.a,read(s.hl),true);s.a=0;if(!(s.f&1)){s.pc=pop();break;}s.a=read(s.de);s.f=logic(s.a);s.a=s.bc>>>8;if(s.f&0x40){s.pc=pop();break;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|(s.bc>>>8);s.bc&=255;const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.pc=0x693e;break;}
    case 0x693e:[s.a,s.f]=sub(s.a,s.bc&255);s.bc=(s.a<<8)|(s.bc&255);push(s.bc);push(s.de);{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=pop();s.pc=0x6949;break;
    default:throw new RangeError('Unsupported BASIC INSTR search preparation');
  }
  return s;
}
