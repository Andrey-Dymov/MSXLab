// BASIC $72BA–$7303: device checks and cassette BIOS call wrappers.
export function stepBasicTapeBios(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const and=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0)|0x10;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x72ba:s.a=s.bc&255;s.pc=0x014d;break;
    case 0x72be:s.a=read(s.hl);write(s.hl,0);s.f=and(s.a);if(!s.a){s.pc=pop();break;}s.sp=(s.sp+2)&65535;cp(0x1a);s.f=(s.f&0xc4)|(s.a&0x28)|0x10;if(!(s.f&0x40)){s.pc=pop();break;}write(s.hl,s.a);s.f=(s.f&0xc4)|(s.a&0x28)|1;s.pc=pop();break;
    case 0x72cd:s.a=s.de&255;cp(8);s.pc=(s.f&0x40)?0x6e6b:pop();break;
    case 0x72d4:push(s.hl);push(s.de);push(s.bc);call(0x00e4,0x72da);break;
    case 0x72da:s.pc=(s.f&1)?0x72f2:0x7300;break;
    case 0x72de:push(s.hl);push(s.de);push(s.bc);push((s.a<<8)|s.f);call(0x00ed,0x72e5);break;
    case 0x72e5:s.pc=(s.f&1)?0x72f2:0x72ff;break;
    case 0x72e9:push(s.hl);push(s.de);push(s.bc);push((s.a<<8)|s.f);call(0x00e1,0x72f0);break;
    case 0x72f0:s.pc=(s.f&1)?0x72f2:0x72ff;break;
    case 0x72f2:call(0x00e7,0x72f5);break;
    case 0x72f5:s.pc=0x73b2;break;
    case 0x72f8:push(s.hl);push(s.de);push(s.bc);push((s.a<<8)|s.f);call(0x00ea,0x72ff);break;
    case 0x72ff:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x7300;break;}
    case 0x7300:s.bc=pop();s.de=pop();s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC cassette BIOS wrapper entry');
  }
  return s;
}
