// BASIC $5B85–$5BBC: parse CIRCLE aspect and initialize the drawing state.
export function stepBasicGraphicsCircleAspect(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x5b85:call(0x0008,0x5b86);break;
    case 0x5b87:call(0x4c64,0x5b8a);break;
    case 0x5b8a:push(s.hl);call(0x2fb2,0x5b8e);break;
    case 0x5b8e:call(0x2e71,0x5b91);break;
    case 0x5b91:if(s.f&0xc0){s.pc=0x475a;break;}call(0x5d63,0x5b9a);break;
    case 0x5b9a:if(!(s.f&0x40)){s.pc=0x5ba3;break;}{const a=s.a;s.a=(a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);write(0xf941,s.a);call(0x3267,0x5ba3);break;}
    case 0x5ba3:s.bc=0x2543;s.de=0x0060;call(0x325c,0x5bac);break;
    case 0x5bac:call(0x2f8a,0x5baf);break;
    case 0x5baf:{writeWord(0xf931,s.hl);s.de=0;writeWord(0xf93d,0);const a=word(0xfcb3),sum=a+a;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)*2>0xfff)?0x10:0)|(sum>0xffff?1:0);s.pc=0x5bbd;break;}
    default:throw new RangeError('Unsupported graphics CIRCLE aspect entry');
  }
  return s;
}
