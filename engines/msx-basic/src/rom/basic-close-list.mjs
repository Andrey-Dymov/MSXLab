// BASIC $6BE7–$6C29: CLOSE channel lists and close-all iteration.
export function stepBasicCloseList(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6be7:if(!(s.f&0x40)){s.pc=0x6c02;break;}push(s.hl);s.pc=0x6bea;break;
    case 0x6bea:push(s.bc);push((s.a<<8)|s.f);s.de=0x6bf3;push(s.de);push(s.bc);s.f=logic(s.a);s.pc=pop();break;
    case 0x6bf3:{const af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();s.a=dec(s.a);if(!(s.f&0x80))s.pc=0x6bea;else{s.hl=pop();s.pc=pop();}break;}
    case 0x6bfb:s.bc=pop();s.hl=pop();s.a=read(s.hl);cp(0x2c);if(!(s.f&0x40))s.pc=pop();else call(0x0010,0x6c02);break;
    case 0x6c02:push(s.bc);s.a=read(s.hl);cp(0x23);if(s.f&0x40)call(0x4666,0x6c09);else call(0x521c,0x6c0c);break;
    case 0x6c09:call(0x521c,0x6c0c);break;
    case 0x6c0c:{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.hl);s.de=0x6bfb;push(s.de);s.f=(s.f&0xc4)|1;s.pc=s.hl;break;}
    case 0x6c14:s.bc=0x6b24;s.a=read(0xf85f);s.pc=0x6be7;break;
    case 0x6c1c:s.a=read(0xf87c);s.f=logic(s.a);if(s.f&0x80)s.pc=pop();else{s.bc=0x6b24;s.a=0;s.f=0x44;s.a=read(0xf85f);s.pc=0x6be7;}break;
    default:throw new RangeError('Unsupported BASIC CLOSE list entry');
  }
  return s;
}
