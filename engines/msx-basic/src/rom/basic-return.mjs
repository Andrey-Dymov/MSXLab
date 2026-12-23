// BASIC RETURN statement $4821–$485A.
// H_RETU, FOR/GOSUB frame search, trap and CHRGTR remain separate boundaries.
export function stepBasicReturn(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  switch(s.pc){
    case 0x4821:call(0xff4d,0x4824);break;
    case 0x4824:write(0xf6a7,s.hl);write(0xf6a8,s.hl>>>8);s.de=0xff00|(s.de&255);call(0x3fe2,0x482c);break;
    case 0x482c:cp(0x8d);if(!(s.f&0x40))s.hl=(s.hl-1)&0xffff;s.pc=0x4831;break;
    case 0x4831:s.sp=s.hl;write(0xf6b1,s.hl);write(0xf6b2,s.hl>>>8);s.de=(s.de&0xff00)|3;if(!(s.f&0x40)){s.pc=0x406f;break;}s.hl=pop();s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);if(!s.a){s.pc=0x4845;break;}s.a=read(s.hl)&1;s.f=logic(s.a)|0x10;if(s.a)call(0x633e,0x4845);else s.pc=0x4845;break;
    case 0x4845:s.bc=pop();s.hl=0x4601;exchangeStack();[s.de,s.hl]=[s.hl,s.de];s.hl=read(0xf6a7)|(read(0xf6a8)<<8);s.hl=(s.hl-1)&0xffff;call(0x0010,0x4850);break;
    case 0x4850:if(!(s.f&0x40)){s.pc=0x47e8;break;}s.hl=s.bc;write(0xf41c,s.hl);write(0xf41d,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.a=0xe1;s.pc=0x485b;break;
    case 0x485a:s.hl=pop();s.pc=0x485b;break;
    default:throw new RangeError('Unsupported BASIC RETURN entry');
  }
  return s;
}
