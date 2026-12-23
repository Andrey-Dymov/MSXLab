// BASIC $6FB7–$7013: cassette save setup and two-byte tape helpers.
export function stepBasicTapeSave(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x6fb7:call(0x7098,0x6fba);break;
    case 0x6fba:s.hl=(s.hl-1)&65535;call(0x0010,0x6fbc);break;
    case 0x6fbc:if(s.f&0x40)s.pc=0x6fc3;else call(0x0008,0x6fbf);break;
    case 0x6fc0:call(0x7a2d,0x6fc3);break;
    case 0x6fc3:push(s.hl);s.a=0xd3;call(0x7125,0x6fc9);break;
    case 0x6fc9:s.hl=read(0xf6c2)|(read(0xf6c3)<<8);write(0xf87d,s.hl);write(0xf87e,s.hl>>>8);s.hl=read(0xf676)|(read(0xf677)<<8);call(0x713e,0x6fd5);break;
    case 0x6fd5:s.hl=pop();s.pc=pop();break;
    case 0x6fd7:s.a=0xd0;call(0x7125,0x6fdc);break;
    case 0x6fdc:s.a=0;s.f=0x44;call(0x72f8,0x6fe0);break;
    case 0x6fe0:s.hl=pop();push(s.hl);call(0x7003,0x6fe5);break;
    case 0x6fe5:s.hl=read(0xf87d)|(read(0xf87e)<<8);push(s.hl);call(0x7003,0x6fec);break;
    case 0x6fec:s.hl=read(0xfcbf)|(read(0xfcc0)<<8);call(0x7003,0x6ff2);break;
    case 0x6ff2:s.de=pop();s.hl=pop();s.pc=0x6ff4;break;
    case 0x6ff4:s.a=read(s.hl);call(0x72de,0x6ff8);break;
    case 0x6ff8:call(0x0020,0x6ff9);break;
    case 0x6ff9:if(!(s.f&1))s.pc=0x6ffe;else{s.hl=(s.hl+1)&65535;s.pc=0x6ff4;}break;
    case 0x6ffe:call(0x00f0,0x7001);break;
    case 0x7001:s.hl=pop();s.pc=pop();break;
    case 0x7003:s.a=s.hl&255;call(0x72de,0x7007);break;
    case 0x7007:s.a=s.hl>>>8;s.pc=0x72de;break;
    case 0x700b:call(0x72d4,0x700e);break;
    case 0x700e:s.hl=(s.hl&0xff00)|s.a;call(0x72d4,0x7012);break;
    case 0x7012:s.hl=(s.a<<8)|(s.hl&255);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC tape save entry');
  }
  return s;
}
