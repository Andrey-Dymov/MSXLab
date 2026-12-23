// BASIC startup screen $7D29–$7D5C; BIOS and text output remain boundaries.
const KEY_DISPLAY_FLAG=0xf3de, VARTAB=0xf6c2, STKTOP=0xf674;
export function stepBasicBootDisplay(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(b,carry=0)=>{const a=s.a,d=a-b-carry,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);s.a=v;};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  switch(s.pc){
    case 0x7d29:s.a=255;write(KEY_DISPLAY_FLAG,s.a);call(0x006c,0x7d31);break;
    case 0x7d31:s.hl=0x7ef2;call(0x6678,0x7d37);break;
    case 0x7d37:s.hl=0x7ee4;call(0x6678,0x7d3d);break;
    case 0x7d3d:s.hl=0x7efd;call(0x6678,0x7d43);break;
    case 0x7d43:s.de=read(VARTAB)|(read(VARTAB+1)<<8);s.hl=read(STKTOP)|(read(STKTOP+1)<<8);s.a=s.hl&255;sub(s.de&255);s.hl=(s.hl&0xff00)|s.a;s.a=s.hl>>>8;sub(s.de>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);s.bc=0xfff2;add16(s.bc);call(0x3412,0x7d57);break;
    case 0x7d57:s.hl=0x7f1b;s.pc=0x6678;break;
    default:throw new RangeError('Unsupported BASIC boot display entry');
  }
  return s;
}
