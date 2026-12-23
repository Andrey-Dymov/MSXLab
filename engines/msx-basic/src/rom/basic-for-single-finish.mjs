// BASIC FOR single-precision branch and common frame setup $45C2–$4600.
export function stepBasicForSingleFinish(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x45c2:call(0x2fb2,0x45c5);break;
    case 0x45c5:call(0x2ecc,0x45c8);break;
    case 0x45c8:s.hl=pop();push(s.bc);push(s.de);s.bc=0x1041;s.de=0;call(0xff39,0x45d4);break;
    case 0x45d4:s.a=read(s.hl);cp(0xdc);s.a=1;if(!(s.f&0x40))s.pc=0x45e9;else call(0x4c65,0x45de);break;
    case 0x45de:push(s.hl);call(0x2fb2,0x45e2);break;
    case 0x45e2:call(0x2ecc,0x45e5);break;
    case 0x45e5:call(0x2e71,0x45e8);break;
    case 0x45e8:s.hl=pop();s.pc=0x45e9;break;
    case 0x45e9:push(s.de);for(let i=0;i<5;i++)push(s.bc);s.pc=0x45ef;break;
    case 0x45ef:s.f=logic(s.a);if(!s.a)s.a=2;s.bc=(s.bc&0xff00)|s.a;call(0x0028,0x45f6);break;
    case 0x45f6:s.bc=(s.a<<8)|(s.bc&255);push(s.bc);push(s.hl);s.hl=read(0xf6a7)|(read(0xf6a8)<<8);{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;} // fall through to shared loop-frame tail
    case 0x45fd:s.bc=0x8200|(s.bc&255);push(s.bc);s.sp=(s.sp+1)&65535;s.pc=0x4601;break;
    default:throw new RangeError('Unsupported BASIC FOR single branch entry');
  }
  return s;
}
