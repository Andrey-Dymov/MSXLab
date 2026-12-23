// BASIC PUT SPRITE $7AAF–$7AF8: validation and position update.
// Coordinate parser and CALATR, RDVRM and WRTVRM BIOS calls remain boundaries.
export function stepBasicPutSpriteStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=b=>{const a=s.a,d=a+b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0);s.a=v;};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  switch(s.pc){
    case 0x7aaf:s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(s.f&0x80){s.pc=0x475a;break;}s.a=read(0xfcaf);s.pc=0x7ab6;break;
    case 0x7ab6:s.f=logic(s.a)|0x10;if(!s.a)s.pc=0x475a;else call(0x0010,0x7abb);break;
    case 0x7abb:call(0x521c,0x7abe);break;
    case 0x7abe:cp(32);if(!(s.f&1)){s.pc=0x475a;break;}push(s.hl);call(0x0087,0x7ac7);break;
    case 0x7ac7:exchangeStack();call(0x0008,0x7ac9);break;
    case 0x7aca:cp(0x2c);if(s.f&0x40)s.pc=0x7af9;else call(0x579c,0x7ad1);break;
    case 0x7ad1:exchangeStack();s.a=s.de&255;call(0x004d,0x7ad6);break;
    case 0x7ad6:s.a=s.bc>>>8;add(s.a);s.a=s.bc&255;s.bc&=255;if(s.f&1){add(0x20);s.bc|=0x8000;}s.pc=0x7ae1;break;
    case 0x7ae1:s.hl=(s.hl+1)&0xffff;call(0x004d,0x7ae5);break;
    case 0x7ae5:s.hl=(s.hl+2)&0xffff;call(0x004a,0x7aea);break;
    case 0x7aea:s.a&=15;s.f=logic(s.a)|0x10;s.a|=s.bc>>>8;s.f=logic(s.a);call(0x004d,0x7af0);break;
    case 0x7af0:s.hl=(s.hl-3)&0xffff;exchangeStack();s.hl=(s.hl-1)&0xffff;call(0x0010,0x7af6);break;
    case 0x7af6:s.bc=pop();if(s.f&0x40)s.pc=pop();else{push(s.bc);s.pc=0x7af9;}break;
    default:throw new RangeError('Unsupported BASIC PUT SPRITE start entry');
  }
  return s;
}
