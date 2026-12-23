// BASIC $5C48–$5C6F: select circle points against arc endpoints.
export function stepBasicGraphicsCircleArc(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x5c48:s.a=4;s.pc=0x5c4a;
    case 0x5c4a:push((s.a<<8)|s.f);push(s.hl);push(s.de);push(s.hl);push(s.de);s.de=word(0xf93b);s.hl=word(0xf936);add(s.hl);add(s.de);writeWord(0xf93b,s.hl);s.hl=word(0xf939);add(s.de);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf93f);call(0x0020,0x5c64);break;
    case 0x5c64:if(s.f&0x40){s.pc=0x5c80;break;}if(!(s.f&1)){s.pc=0x5c70;break;}s.hl=word(0xf933);call(0x0020,0x5c6c);break;
    case 0x5c6c:s.pc=(s.f&0x40)?0x5c78:(!(s.f&1)?0x5c90:0x5c70);break;
    default:throw new RangeError('Unsupported graphics CIRCLE arc entry');
  }
  return s;
}
