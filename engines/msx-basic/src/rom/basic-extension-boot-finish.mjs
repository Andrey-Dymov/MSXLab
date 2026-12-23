// BASIC extension ROM scan completion and boot $7DBE–$7E19; slot access is external.
const SLOT_ATTRIBUTES=0xfcc9, VARTAB=0xf6c2, TXTTAB=0xf676, BASROM=0xfbb1;
export function stepBasicExtensionBootFinish(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const add=b=>{const a=s.a,d=a+b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0);s.a=v;};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  switch(s.pc){
    case 0x7dbe:exchangeStack();write(s.hl,s.bc>>>8);s.hl=(s.hl+1)&65535;exchangeStack();s.de=0x3ffe;add16(s.de);s.a=s.hl>>>8;cp(0xc0);if(s.f&1){s.pc=0x7d87;break;}s.hl=pop();s.hl=(s.hl+1)&65535;s.a=s.bc&255;s.f=logic(s.a)|0x10;s.de=12;s.pc=(s.f&0x80)?0x7dd5:0x7de0;break;
    case 0x7dd5:add(4);s.bc=(s.bc&0xff00)|s.a;cp(0x90);if(s.f&1){s.pc=0x7d82;break;}s.a&=3;s.f=logic(s.a)|0x10;s.bc=(s.bc&0xff00)|s.a;s.a=0x19;s.pc=0x7de1;break;
    case 0x7de0:add16(s.de);s.pc=0x7de1;break;
    case 0x7de1:s.de=(pop()+1)&65535;s.bc=(s.bc&0xff00)|inc(s.bc&255);s.a=s.bc&255;cp(4);if(s.f&1)s.pc=0x7d7e;else{s.hl=SLOT_ATTRIBUTES;s.bc=0x4000|(s.bc&255);s.pc=0x7dee;}break;
    case 0x7dee:for(;;){s.a=read(s.hl);add(s.a);if(s.f&1){s.pc=0x7df6;break;}s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=pop();break;}}break;
    case 0x7df6:call(0x7e2a,0x7df9);break;
    case 0x7df9:call(0x0024,0x7dfc);break;
    case 0x7dfc:s.hl=read(VARTAB)|(read(VARTAB+1)<<8);s.de=0xc000;call(0x0020,0x7e03);break;
    case 0x7e03:if(s.f&1){[s.de,s.hl]=[s.hl,s.de];write(VARTAB,s.hl);write(VARTAB+1,s.hl>>>8);}s.pc=0x7e09;break;
    case 0x7e09:s.hl=(read(0x8008)|(read(0x8009)<<8));s.hl=(s.hl+1)&65535;write(TXTTAB,s.hl);write(TXTTAB+1,s.hl>>>8);s.a=s.hl>>>8;write(BASROM,s.a);s.pc=0x7e14;break;
    case 0x7e14:call(0x629a,0x7e17);break;
    case 0x7e17:s.pc=0x4601;break;
    default:throw new RangeError('Unsupported BASIC extension boot finish entry');
  }
  return s;
}
