// BASIC $5E9A–$5EA8: DIM list continuation and array lookup entry.
export function stepBasicDimEntry(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5e9a:s.hl=(s.hl-1)&65535;call(0x0010,0x5e9c);break;
    case 0x5e9c:if(s.f&0x40){s.pc=pop();break;}call(0x0008,0x5e9e);break;
    case 0x5e9f:s.bc=0x5e9a;push(s.bc);s.a|=0xaf;s.f=logic(s.a);write(0xf662,s.a);s.bc=(s.bc&0xff00)|read(s.hl);s.pc=0x5ea9;break;
    default:throw new RangeError('Unsupported BASIC DIM entry');
  }
  return s;
}
