// BASIC $5FBA–$5FE7: collect array subscripts and preserve DIM state.
export function stepBasicArraySubscript(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x5fba:push(s.hl);s.hl=word(0xf662);{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;}s.de=(s.a<<8)|(s.de&255);s.pc=0x5fc0;break;
    case 0x5fc0:push(s.de);push(s.bc);call(0x4755,0x5fc5);break;
    case 0x5fc5:{s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;[s.de,s.hl]=[s.hl,s.de];const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;push(s.hl);[s.de,s.hl]=[s.hl,s.de];const a=s.a;s.a=(a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);s.de=(s.a<<8)|(s.de&255);s.a=read(s.hl);cp(0x2c);if(s.f&0x40){s.pc=0x5fc0;break;}cp(0x29);if(s.f&0x40){s.pc=0x5fdc;break;}cp(0x5d);s.pc=(s.f&0x40)?0x5fdc:0x4055;break;}
    case 0x5fdc:call(0x0010,0x5fdd);break;
    case 0x5fdd:writeWord(0xf6bc,s.hl);s.hl=pop();writeWord(0xf662,s.hl);s.de&=0xff00;push(s.de);s.de=0xf5e5;s.pc=0x5fea;break;
    default:throw new RangeError('Unsupported BASIC array subscript entry');
  }
  return s;
}
