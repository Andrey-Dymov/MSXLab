// BASIC $5C70–$5CCC: select and emit circle points and arc boundaries.
export function stepBasicGraphicsCircleRender(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5c70:s.a=read(0xf938);s.f=logic(s.a);s.pc=s.a?0x5c9a:0x5c96;break;
    case 0x5c78:{const a=read(0xf935),v=a+a;s.a=v&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(v>255?1:0);s.pc=(s.f&1)?0x5c86:0x5c9a;break;}
    case 0x5c80:{const a=read(0xf935);s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);s.pc=(s.f&1)?0x5c86:0x5c9a;break;}
    case 0x5c86:s.de=pop();s.hl=pop();call(0x5cdc,0x5c8b);break;
    case 0x5c8b:call(0x5ccd,0x5c8e);break;
    case 0x5c8e:s.pc=0x5caa;break;
    case 0x5c90:s.a=read(0xf938);s.f=logic(s.a);s.pc=s.a?0x5c96:0x5c9a;break;
    case 0x5c96:s.de=pop();s.hl=pop();s.pc=0x5caa;break;
    case 0x5c9a:s.de=pop();s.hl=pop();call(0x5cdc,0x5c9f);break;
    case 0x5c9f:call(0x010e,0x5ca2);break;
    case 0x5ca2:if(!(s.f&1)){s.pc=0x5caa;break;}call(0x0111,0x5ca7);break;
    case 0x5ca7:call(0x0120,0x5caa);break;
    case 0x5caa:{s.de=pop();s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;if(!s.a){s.pc=pop();break;}push((s.a<<8)|s.f);push(s.de);s.de=word(0xf945);call(0x5b0b,0x5cb8);break;}
    case 0x5cb8:writeWord(0xf945,s.hl);[s.de,s.hl]=[s.hl,s.de];s.de=pop();push(s.hl);s.hl=word(0xf947);[s.de,s.hl]=[s.hl,s.de];writeWord(0xf947,s.hl);call(0x5b0b,0x5cc8);break;
    case 0x5cc8:{s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x5c4a;break;}
    default:throw new RangeError('Unsupported graphics CIRCLE render entry');
  }
  return s;
}
