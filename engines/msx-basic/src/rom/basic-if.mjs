// BASIC IF and LPRINT prefix $49E5–$4A23. Expression evaluation, hooks,
// statement scanning, line dispatch and printer output are external boundaries.
export function shouldExecuteThen(conditionIsZero) { return !conditionIsZero; }
export function stepBasicIf(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&128)|(b&40)|(v===0?64:0)|((a^b^d)&16)|(((a^b)&(a^v)&128)?4:0)|2|(d<0?1:0);};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=a=>{const v=(a-1)&255;s.f=(s.f&1)|(v&168)|(v===0?64:0)|((a&15)===0?16:0)|(a===128?4:0)|2;return v;};
  switch(s.pc){
    case 0x49e5:call(0x4c64,0x49e8);break;
    case 0x49e8:s.a=read(s.hl);cp(0x2c);if(s.f&64)call(0x4666,0x49ee);else s.pc=0x49ee;break;
    case 0x49ee:cp(0x89);if(s.f&64)s.pc=0x49f5;else call(0x0008,0x49f3);break;
    case 0x49f4:s.hl=(s.hl-1)&65535;s.pc=0x49f5;break;
    case 0x49f5:push(s.hl);call(0x2ea1,0x49f9);break;
    case 0x49f9:s.hl=pop();s.pc=shouldExecuteThen(Boolean(s.f&64))?0x49fc:0x4a0c;break;
    case 0x49fc:call(0x0010,0x49fd);break;
    case 0x49fd:if(s.f&64){s.pc=pop();break;}cp(0x0e);if(s.f&64){s.pc=0x47e8;break;}cp(0x0d);if(!(s.f&64)){s.pc=0x4646;break;}s.hl=read(0xf66a)|(read(0xf66b)<<8);s.pc=pop();break;
    case 0x4a0c:s.de=(s.de&0xff)|0x100;s.pc=0x4a0e;break;
    case 0x4a0e:call(0x485b,0x4a11);break;
    case 0x4a11:s.f=logic(s.a);if(s.f&64)s.pc=pop();else call(0x0010,0x4a14);break;
    case 0x4a14:cp(0xa1);if(!(s.f&64)){s.pc=0x4a0e;break;}s.de=(dec(s.de>>>8)<<8)|(s.de&255);s.pc=(s.f&64)?0x49fc:0x4a0e;break;
    case 0x4a1d:s.a=1;write(0xf416,s.a);s.pc=0x4a29;break;
    default:throw new RangeError('Unsupported BASIC IF entry');
  }
  return s;
}
