// BASIC $7374–$73B6: read a line from a file and finish program loading.
export function stepBasicFileLineInput(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x7374:call(0xfeee,0x7377);break;
    case 0x7377:s.bc=0xff00|(s.bc&255);s.hl=0xf55e;s.pc=0x737c;break;
    case 0x737c:call(0x6c71,0x737f);break;
    case 0x737f:if(s.f&1){s.pc=0x7397;break;}write(s.hl,s.a);cp(13);if(s.f&0x40){s.pc=0x7391;break;}cp(9);if(s.f&0x40){s.pc=0x738e;break;}cp(10);s.pc=(s.f&0x40)?0x737c:0x738e;break;
    case 0x738e:s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);s.pc=(s.bc>>>8)?0x737c:0x7391;break;
    case 0x7391:s.a=0;s.f=0x44;write(s.hl,0);s.hl=0xf55d;s.pc=pop();break;
    case 0x7397:s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);s.pc=(s.f&0x40)?0x739a:0x7391;break;
    case 0x739a:s.a=read(0xf87c)&0x80;s.f=logic(s.a)|0x10;write(0xf87c,s.a);call(0x6d7b,0x73a5);break;
    case 0x73a5:s.a=read(0xf866);s.f=logic(s.a)|0x10;if(!s.a)s.pc=0x411e;else call(0x629a,0x73af);break;
    case 0x73af:s.pc=0x4601;break;
    case 0x73b2:s.de=(s.de&0xff00)|19;s.pc=0x406f;break;
    default:throw new RangeError('Unsupported BASIC file line input entry');
  }
  return s;
}
