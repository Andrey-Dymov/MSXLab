// BASIC $6023–$6063: create an array descriptor and reserve its dimensions.
export function stepBasicArrayCreate(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x6023:s.a=read(0xf663);write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.de=s.a;{const af=pop();s.a=af>>>8;s.f=af&255;}if(s.f&0x40){s.pc=0x475a;break;}write(s.hl,s.bc&255);s.hl=(s.hl+1)&65535;write(s.hl,s.bc>>>8);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|s.a;call(0x625e,0x6037);break;
    case 0x6037:s.hl=(s.hl+2)&65535;writeWord(0xf69d,s.hl);write(s.hl,s.bc&255);s.hl=(s.hl+1)&65535;s.a=read(0xf662);{const a=s.a;s.a=((a<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);}s.a=s.bc&255;s.pc=0x6043;break;
    case 0x6043:s.bc=11;if(s.f&1)s.bc=(pop()+1)&65535;s.pc=0x604a;break;
    case 0x604a:write(s.hl,s.bc&255);push((s.a<<8)|s.f);s.hl=(s.hl+1)&65535;write(s.hl,s.bc>>>8);s.hl=(s.hl+1)&65535;call(0x314a,0x6052);break;
    case 0x6052:{const af=pop();s.a=af>>>8;s.f=af&255;const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;if(s.a){s.pc=0x6043;break;}push((s.a<<8)|s.f);s.bc=s.de;[s.de,s.hl]=[s.hl,s.de];const before=s.hl,sum=before+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);if(s.f&1){s.pc=0x6275;break;}call(0x6267,0x6061);break;}
    case 0x6061:writeWord(0xf6c6,s.hl);s.pc=0x6064;break;
    default:throw new RangeError('Unsupported BASIC array creation entry');
  }
  return s;
}
