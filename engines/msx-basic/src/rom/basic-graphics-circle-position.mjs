// BASIC $5CCD–$5CEA: convert circle offsets to absolute coordinates.
export function stepBasicGraphicsCirclePosition(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x5ccd:s.hl=word(0xfcb7);writeWord(0xfcb3,s.hl);s.hl=word(0xfcb9);writeWord(0xfcb5,s.hl);s.pc=0x593c;break;
    case 0x5cdc:push(s.de);s.de=word(0xfcb7);add(s.de);s.bc=s.hl;s.de=pop();s.hl=word(0xfcb9);add(s.de);[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    default:throw new RangeError('Unsupported graphics CIRCLE position entry');
  }
  return s;
}
