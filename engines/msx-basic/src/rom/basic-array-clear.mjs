// BASIC $6064–$6081, $60AD–$60B0: clear array memory and prepare indexing.
export function stepBasicArrayClear(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x6064:s.hl=(s.hl-1)&65535;write(s.hl,0);call(0x0020,0x6068);break;
    case 0x6068:if(!(s.f&0x40)){s.pc=0x6064;break;}s.bc=(s.bc+1)&65535;s.de=(s.a<<8)|(s.de&255);s.hl=word(0xf69d);s.de=(s.de&0xff00)|read(s.hl);[s.de,s.hl]=[s.hl,s.de];add(s.hl);add(s.bc);[s.de,s.hl]=[s.hl,s.de];s.hl=(s.hl-2)&65535;write(s.hl,s.de&255);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=(s.hl+1)&65535;{const af=pop();s.a=af>>>8;s.f=af&255;}s.pc=(s.f&1)?0x60ad:0x607d;break;
    case 0x607d:s.bc=(s.a<<8)|s.a;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.de=(0xe100)|(s.de&255);s.pc=0x6083;break;
    case 0x60ad:s.hl=word(0xf6bc);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC array clear entry');
  }
  return s;
}
