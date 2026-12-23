// BASIC $61CC–$6208: advance PRINT USING operands and release the format.
export function stepBasicPrintUsingFinish(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x61cc:s.hl=(pop()-1)&65535;call(0x0010,0x61cf);break;
    case 0x61cf:s.f=(s.f&0xc4)|1;if(s.f&0x40){s.pc=0x61dd;break;}write(0xf6a6,s.a);{const [,f]=sub(s.a,0x3b,true);s.f=f;}if(s.f&0x40){s.pc=0x61dc;break;}call(0x0008,0x61da);break;
    case 0x61db:s.bc=0xd700|(s.bc&255);s.pc=0x61dd;break;
    case 0x61dc:call(0x0010,0x61dd);break;
    case 0x61dd:s.bc=pop();[s.de,s.hl]=[s.hl,s.de];s.hl=pop();push(s.hl);push((s.a<<8)|s.f);push(s.de);[s.a,s.f]=sub(read(s.hl),s.bc>>>8);s.hl=(s.hl+1)&65535;s.de=s.a;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;add(s.de);s.a=s.bc>>>8;s.f=logic(s.a);s.pc=s.a?0x60f6:0x61f9;break;
    case 0x61f5:call(0x6246,0x61f8);break;
    case 0x61f8:call(0x0018,0x61f9);break;
    case 0x61f9:s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}s.pc=(s.f&0x40)?0x61fe:0x60bf;break;
    case 0x61fe:if(s.f&1){call(0x7328,0x6201);break;}s.pc=0x6201;break;
    case 0x6201:{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;call(0x67d6,0x6205);break;}
    case 0x6205:s.hl=pop();s.pc=0x4aff;break;
    default:throw new RangeError('Unsupported PRINT USING finish entry');
  }
  return s;
}
