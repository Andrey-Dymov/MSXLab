// BASIC $5DFF–$5E41: scale and rotate DRAW vectors, then update the graphics cursor.
export function stepBasicGraphicsDrawMove(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const rra=()=>{const a=s.a;s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);};
  const doubleA=()=>{const a=s.a,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(sum>255?1:0);};
  switch(s.pc){
    case 0x5dff:call(0x5e66,0x5e02);break;
    case 0x5e02:push(s.de);s.de=s.bc;call(0x5e66,0x5e08);break;
    case 0x5e08:[s.de,s.hl]=[s.hl,s.de];s.de=pop();s.a=read(0xfcbd);rra();if(!(s.f&1)){s.pc=0x5e16;break;}push((s.a<<8)|s.f);call(0x587b,0x5e14);break;
    case 0x5e14:{[s.de,s.hl]=[s.hl,s.de];const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x5e16;break;}
    case 0x5e16:rra();if(!(s.f&1)){s.pc=0x5e1f;break;}call(0x587b,0x5e1c);break;
    case 0x5e1c:call(0x5b0b,0x5e1f);break;
    case 0x5e1f:call(0x5cdc,0x5e22);break;
    case 0x5e22:s.a=read(0xfcbb);doubleA();if(s.f&1){s.pc=0x5e31;break;}push((s.a<<8)|s.f);push(s.bc);push(s.de);call(0x5ccd,0x5e2e);break;
    case 0x5e2e:{s.de=pop();s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x5e31;break;}
    case 0x5e31:doubleA();if(!(s.f&1)){writeWord(0xfcb9,s.de);s.hl=s.bc;writeWord(0xfcb7,s.hl);}s.pc=0x5e3d;break;
    case 0x5e3d:s.a=0;s.f=0x44;write(0xfcbb,0);s.pc=pop();break;
    default:throw new RangeError('Unsupported graphics DRAW movement entry');
  }
  return s;
}
