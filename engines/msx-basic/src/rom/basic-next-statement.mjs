// BASIC next-statement flow $4601–$463F. Hooks, CTRL-STOP, traps and output are boundaries.
// Interrupt timing and execution inside BIOS are handled separately.
export function stepBasicNextStatement(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x4601:call(0xff3e,0x4604);break;
    case 0x4604:write(0xf6b1,s.sp);write(0xf6b2,s.sp>>>8);call(0x00ba,0x460b);break;
    case 0x460b:s.a=read(0xfbd8);s.f=logic(s.a);if(s.a)call(0x6389,0x4612);else s.pc=0x4612;break;
    case 0x4612:s.iff1=true;s.iff2=true;write(0xf6af,s.hl);write(0xf6b0,s.hl>>>8);s.a=read(s.hl);cp(0x3a);if(s.f&0x40){s.pc=0x4640;break;}s.f=logic(s.a);if(s.a){s.pc=0x4055;break;}s.hl=(s.hl+1)&0xffff;s.pc=0x4620;break;
    case 0x4620:s.a=read(s.hl);s.hl=(s.hl+1)&0xffff;s.a|=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=0x4039;break;}s.hl=(s.hl+1)&0xffff;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&0xffff;s.de=(read(s.hl)<<8)|(s.de&255);[s.de,s.hl]=[s.hl,s.de];write(0xf41c,s.hl);write(0xf41d,s.hl>>>8);s.a=read(0xf7c4);s.f=logic(s.a);if(!s.a){s.pc=0x463f;break;}push(s.de);s.a=0x5b;call(0x0018,0x4638);break;
    case 0x4638:call(0x3412,0x463b);break;
    case 0x463b:s.a=0x5d;call(0x0018,0x463e);break;
    case 0x463e:s.de=pop();s.pc=0x463f;break;
    case 0x463f:[s.de,s.hl]=[s.hl,s.de];s.pc=0x4640;break;
    default:throw new RangeError('Unsupported BASIC next-statement entry');
  }
  return s;
}
