// BASIC FOR frame preparation $4554–$458A; parsing/numeric routines remain boundaries.
const ENDFOR=0xf6a1, CURLIN=0xf41c;
export function stepBasicForFrame(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x4554:s.de=pop();
    case 0x4555:[s.de,s.hl]=[s.hl,s.de];s.bc=(s.bc&0xff00)|12;call(0x625e,0x455b);break;
    case 0x455b:push(s.hl);s.hl=read(ENDFOR)|(read(ENDFOR+1)<<8);exchangeStack();push(s.hl);s.hl=read(CURLIN)|(read(CURLIN+1)<<8);exchangeStack();call(0x0008,0x4566);break;
    case 0x4567:call(0x0028,0x4568);break;
    case 0x4568:if(s.f&0x40)s.pc=0x406d;else{push((s.a<<8)|s.f);call(0x4c64,0x456f);}break;
    case 0x456f:{const af=pop();s.a=af>>>8;s.f=af&255;push(s.hl);if(!(s.f&1))s.pc=0x458b;else if(!(s.f&0x80))s.pc=0x45c2;else call(0x2f8a,0x4579);break;}
    case 0x4579:exchangeStack();s.de=1;s.a=read(s.hl);cp(0xdc);if(s.f&0x40)call(0x520e,0x4583);else s.pc=0x4583;break;
    case 0x4583:push(s.de);push(s.hl);[s.de,s.hl]=[s.hl,s.de];call(0x2eab,0x4589);break;
    case 0x4589:s.pc=0x45e8;break;
    default:throw new RangeError('Unsupported BASIC FOR frame entry');
  }
  return s;
}
