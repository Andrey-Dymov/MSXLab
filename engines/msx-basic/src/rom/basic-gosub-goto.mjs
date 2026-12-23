// BASIC trap GOSUB and GOTO $47CF–$4820; search and parsing are boundaries.
const CURRENT_LINE=0xf41c, CONTINUE_TEXT=0xf6af, SAVED_STACK=0xf6b1;
const SAVED_TOKEN=0xf668, CONSTANT_TEXT=0xf666, POINTER_FLAG=0xf6a9;
export function stepBasicGosubGoto(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x47cf:push(s.hl);push(s.hl);s.hl=read(CURRENT_LINE)|(read(CURRENT_LINE+1)<<8);exchangeStack();push(s.bc);s.a=0x8d;push((s.a<<8)|s.f);s.sp=(s.sp+1)&65535;[s.de,s.hl]=[s.hl,s.de];s.hl=(s.hl-1)&65535;write(CONTINUE_TEXT,s.hl);write(CONTINUE_TEXT+1,s.hl>>>8);s.hl=(s.hl+1)&65535;write(SAVED_STACK,s.sp);write(SAVED_STACK+1,s.sp>>>8);s.pc=0x4620;break;
    case 0x47e7:push(s.bc);s.pc=0x47e8;break;
    case 0x47e8:call(0x4769,0x47eb);break;
    case 0x47eb:s.a=read(SAVED_TOKEN);cp(13);[s.de,s.hl]=[s.hl,s.de];if(s.f&0x40){s.pc=pop();break;}cp(14);if(!(s.f&0x40)){s.pc=0x4055;break;}[s.de,s.hl]=[s.hl,s.de];push(s.hl);s.hl=read(CONSTANT_TEXT)|(read(CONSTANT_TEXT+1)<<8);exchangeStack();call(0x485d,0x4800);break;
    case 0x4800:s.hl=(s.hl+1)&65535;push(s.hl);s.hl=read(CURRENT_LINE)|(read(CURRENT_LINE+1)<<8);call(0x0020,0x4806);break;
    case 0x4806:s.hl=pop();if(s.f&1)call(0x4298,0x480a);else s.pc=0x480a;break;
    case 0x480a:if(!(s.f&1))call(0x4295,0x480d);else s.pc=0x480d;break;
    case 0x480d:if(!(s.f&1)){s.pc=0x481c;break;}s.bc=(s.bc-1)&65535;s.a=13;write(POINTER_FLAG,s.a);s.hl=pop();call(0x5583,0x4819);break;
    case 0x4819:s.hl=s.bc;s.pc=pop();break;
    case 0x481c:s.de=(s.de&0xff00)|8;s.pc=0x406f;break;
    default:throw new RangeError('Unsupported BASIC trap GOSUB/GOTO entry');
  }
  return s;
}
