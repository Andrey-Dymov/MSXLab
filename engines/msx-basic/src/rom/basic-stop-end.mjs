// BASIC $63E3–$6423: STOP/END and preserve state for CONT.
export function stepBasicStopEnd(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=a=>{const v=(a+1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);return v;};
  switch(s.pc){
    case 0x63e3:s.pc=(s.f&0x40)?0x63e6:0x77a5;break;
    case 0x63e6:if(!(s.f&0x40)){s.pc=pop();break;}s.a=inc(s.a);s.pc=0x63f4;break;
    case 0x63ea:if(!(s.f&0x40)){s.pc=pop();break;}s.a=0;s.f=0x44;write(0xf6bb,0);push((s.a<<8)|s.f);call(0x6c1c,0x63f3);break;
    case 0x63f3:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x63f4;break;}
    case 0x63f4:writeWord(0xf6af,s.hl);s.hl=0xf67a;writeWord(0xf678,s.hl);s.hl=0xfff6;s.pc=0x6400;break;
    case 0x63fe:s.a=0xff;s.f=logic(s.a);s.pc=0x6400;break;
    case 0x6400:s.bc=pop();s.pc=0x6401;break;
    case 0x6401:s.hl=word(0xf41c);push(s.hl);s.pc=0x6405;break;
    case 0x6405:push((s.a<<8)|s.f);s.a=(s.hl&255)&(s.hl>>>8);s.f=logic(s.a)|0x10;s.a=inc(s.a);if(s.a){writeWord(0xf6be,s.hl);s.hl=word(0xf6af);writeWord(0xf6c0,s.hl);}call(0x7304,0x6417);break;
    case 0x6414:call(0x7304,0x6417);break;
    case 0x6417:call(0x7323,0x641a);break;
    case 0x641a:{const af=pop();s.a=af>>>8;s.f=af&255;s.hl=0x3fdc;s.pc=(s.f&0x40)?0x411e:0x40fd;break;}
    default:throw new RangeError('Unsupported BASIC STOP/END entry');
  }
  return s;
}
