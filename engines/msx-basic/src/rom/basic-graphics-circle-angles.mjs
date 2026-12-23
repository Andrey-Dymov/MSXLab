// BASIC $5B3E–$5B84: prepare CIRCLE arc endpoints and default aspect.
export function stepBasicGraphicsCircleAngles(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5b3e:s.bc=(s.bc&0xff00)|1;s.de=0;call(0x5d17,0x5b46);break;
    case 0x5b46:push(s.de);s.bc=(s.bc&0xff00)|0x80;s.de=0xffff;call(0x5d17,0x5b4f);break;
    case 0x5b4f:{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;s.a=0;s.f=0x44;[s.de,s.hl]=[s.hl,s.de];call(0x0020,0x5b53);break;}
    case 0x5b53:s.a=0;if(s.f&1){s.a=0xff;s.f=0xbb;[s.de,s.hl]=[s.hl,s.de];push((s.a<<8)|s.f);const a=read(0xf935);s.bc=(s.bc&0xff00)|a;const rotated=((a<<2)|(a>>>6))&255,combined=rotated|a;write(0xf935,((combined>>>1)|((combined&1)<<7))&255);const af=pop();s.a=af>>>8;s.f=af&255;}s.pc=0x5b66;break;
    case 0x5b66:write(0xf938,s.a);writeWord(0xf93f,s.de);writeWord(0xf933,s.hl);s.hl=(pop()-1)&0xffff;call(0x0010,0x5b73);break;
    case 0x5b73:if(!(s.f&0x40)){s.pc=0x5b85;break;}push(s.hl);call(0x0126,0x5b79);break;
    case 0x5b79:s.a=s.hl>>>8;s.f=logic(s.a);if(s.a){s.a=1;write(0xf941,1);[s.de,s.hl]=[s.hl,s.de];}s.pc=0x5baf;break;
    default:throw new RangeError('Unsupported graphics CIRCLE angles entry');
  }
  return s;
}
