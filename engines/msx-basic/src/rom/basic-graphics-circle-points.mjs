// BASIC $5C06–$5C47: prepare and mirror offsets for circle points.
export function stepBasicGraphicsCirclePoints(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x5c06:writeWord(0xf939,s.de);push(s.hl);s.hl=0;writeWord(0xf93b,0);call(0x5bfa,0x5c14);break;
    case 0x5c14:writeWord(0xf945,s.hl);s.hl=pop();[s.de,s.hl]=[s.hl,s.de];push(s.hl);call(0x5bfa,0x5c1d);break;
    case 0x5c1d:writeWord(0xf947,s.de);s.de=pop();call(0x5b0b,0x5c25);break;
    case 0x5c25:call(0x5c48,0x5c28);break;
    case 0x5c28:{push(s.hl);push(s.de);s.hl=word(0xf936);writeWord(0xf93b,s.hl);s.de=word(0xf939);const a=s.hl,b=s.de,d=a-b,v=d&65535;s.hl=v;s.f=((v>>>8)&0xa8)|(v===0?0x40:0)|(((a^b^d)&0x1000)?0x10:0)|(((a^b)&(a^v)&0x8000)?4:0)|2|(d<0?1:0);writeWord(0xf939,s.hl);s.hl=word(0xf945);call(0x587b,0x5c40);break;}
    case 0x5c40:writeWord(0xf945,s.hl);s.de=pop();s.hl=pop();call(0x5b0b,0x5c48);break;
    default:throw new RangeError('Unsupported graphics CIRCLE point entry');
  }
  return s;
}
