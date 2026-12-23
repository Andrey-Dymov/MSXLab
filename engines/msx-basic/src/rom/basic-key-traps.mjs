// BASIC KEY and event-token dispatch, ROM $77D4–$780F.
export function stepBasicKeyTraps(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  switch(s.pc){
    case 0x77d4:call(0x521c,0x77d7);break;
    case 0x77d7:s.a=dec(s.a);cp(10);if(!(s.f&1)){s.pc=0x475a;break;}s.a=read(s.hl);push(s.hl);call(0x77e8,0x77e2);break;
    case 0x77e2:{s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;call(0x0010,0x77e5);break;}
    case 0x77e5:s.pc=0x4612;break;
    case 0x77e8:s.de&=255;s.hl=0xfbcd;add16(s.de);push(s.hl);s.hl=0xfc49;add16(s.de);add16(s.de);add16(s.de);call(0x77fe,0x77f8);break;
    case 0x77f8:s.a=read(s.hl)&1;s.f=logic(s.a)|0x10;s.hl=pop();write(s.hl,s.a);s.pc=pop();break;
    case 0x77fe:cp(0x95);if(s.f&0x40){s.pc=0x631b;break;}cp(0xeb);if(s.f&0x40){s.pc=0x632b;break;}cp(0x90);s.pc=(s.f&0x40)?0x6331:0x4055;break;
    default:throw new RangeError('Unsupported BASIC KEY trap entry');
  }
  return s;
}
