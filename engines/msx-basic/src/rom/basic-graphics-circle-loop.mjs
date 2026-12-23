// BASIC $5BBD–$5C05: circle stepping and coordinate scaling.
export function stepBasicGraphicsCircleLoop(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5bbd:call(0x00bd,0x5bc0);break;
    case 0x5bc0:{const e=s.de&255;s.a=(e>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(e&1);if(s.f&1){s.pc=0x5bda;break;}push(s.de);push(s.hl);s.hl=(s.hl+1)&0xffff;[s.de,s.hl]=[s.hl,s.de];call(0x59b4,0x5bcb);break;}
    case 0x5bcb:[s.de,s.hl]=[s.hl,s.de];s.de=(s.de+1)&0xffff;call(0x59b4,0x5bd0);break;
    case 0x5bd0:call(0x5c06,0x5bd3);break;
    case 0x5bd3:s.de=pop();s.hl=pop();call(0x0020,0x5bd6);break;
    case 0x5bd6:if(!(s.f&1)){s.pc=0x5a08;break;}[s.de,s.hl]=[s.hl,s.de];s.pc=0x5bda;break;
    case 0x5bda:{
      const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
      s.bc=s.hl;s.hl=(word(0xf93d)+1)&65535;add(s.de);add(s.de);const a=s.hl>>>8,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(sum>255?1:0);
      if(s.f&1){s.pc=0x5bf2;break;}push(s.de);[s.de,s.hl]=[s.hl,s.de];s.hl=s.bc;add(s.hl);s.hl=(s.hl-1)&65535;[s.de,s.hl]=[s.hl,s.de];s.f=logic(s.a);
      const left=s.hl,right=s.de,d=left-right,v=d&65535;s.hl=v;s.f=((v>>>8)&0xa8)|(v===0?0x40:0)|(((left^right^d)&0x1000)?0x10:0)|(((left^right)&(left^v)&0x8000)?4:0)|2|(d<0?1:0);s.bc=(s.bc-1)&65535;s.de=pop();s.pc=0x5bf2;break;
    }
    case 0x5bf2:write(0xf93d,s.hl);write(0xf93e,s.hl>>>8);s.hl=s.bc;s.de=(s.de+1)&65535;s.pc=0x5bbd;break;
    case 0x5bfa:push(s.de);call(0x5ceb,0x5bfe);break;
    case 0x5bfe:s.hl=pop();s.a=read(0xf941);s.f=logic(s.a);if(s.a)[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    default:throw new RangeError('Unsupported graphics CIRCLE loop entry');
  }
  return s;
}
