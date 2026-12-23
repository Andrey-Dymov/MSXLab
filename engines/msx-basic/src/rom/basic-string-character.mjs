// BASIC $67FF–$6824: LEN, ASC and CHR$ preparation.
export function stepBasicStringCharacter(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const push=value=>{s.sp=(s.sp-1)&0xffff;memory.write(s.sp,value>>>8);s.sp=(s.sp-1)&0xffff;memory.write(s.sp,value&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let parity=a;parity^=parity>>>4;parity^=parity>>>2;parity^=parity>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(parity&1)?4:0);};
  switch(s.pc){
    case 0x67ff:s.bc=0x4fcf;push(s.bc);s.pc=0x6803;break;
    case 0x6803:call(0x67d0,0x6806);break;
    case 0x6806:s.a=0;s.f=0x44;s.de&=0xff;s.a=read(s.hl);s.f=logic(s.a);s.pc=pop();break;
    case 0x680b:s.bc=0x4fcf;push(s.bc);s.pc=0x680f;break;
    case 0x680f:call(0x6803,0x6812);break;
    case 0x6812:if(s.f&0x40){s.pc=0x475a;break;}s.hl=(s.hl+1)&0xffff;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&0xffff;s.de=(read(s.hl)<<8)|(s.de&255);s.a=read(s.de);s.pc=pop();break;
    case 0x681b:call(0x6625,0x681e);break;
    case 0x681e:call(0x521f,0x6821);break;
    case 0x6821:s.hl=read(0xf699)|(read(0xf69a)<<8);memory.write(s.hl,s.de&255);s.pc=0x6825;break;
    default:throw new RangeError('Unsupported BASIC string character entry');
  }
  return s;
}
