// BASIC KEY LIST, ROM $786C–$78A5. The character converter and output are BIOS boundaries.
const KEY_STRINGS = 0xf87f;
const KEY_COUNT = 10;
const KEY_STRING_BYTES = 16;
export function stepBasicKeyList(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x786c:cp(0x93);if(!(s.f&0x40))s.pc=0x78ae;else call(0x0010,0x7871);break;
    case 0x7871:push(s.hl);s.hl=KEY_STRINGS;s.bc=(s.bc&0xff00)|KEY_COUNT;s.pc=0x7877;break;
    case 0x7877:s.bc=(KEY_STRING_BYTES<<8)|(s.bc&255);s.pc=0x7879;break;
    case 0x7879:s.a=read(s.hl);s.hl=(s.hl+1)&65535;call(0x00ab,0x787e);break;
    case 0x787e:if(s.f&1){s.pc=0x7891;break;}s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(s.f&0x40){s.pc=0x789e;break;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|s.a;call(0x00ab,0x7889);break;
    case 0x7889:if(s.f&0x40)s.pc=0x7891;else{s.a=1;call(0x0018,0x788e);}break;
    case 0x788e:s.a=s.de&255;s.pc=0x789b;break;
    case 0x7891:cp(0x7f);if(s.f&0x40)s.pc=0x7899;else{cp(0x20);s.pc=(s.f&1)?0x7899:0x789b;}break;
    case 0x7899:s.a=0x20;s.pc=0x789b;break;
    case 0x789b:call(0x0018,0x789c);break;
    case 0x789c:s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);s.pc=(s.bc>>>8)?0x7879:0x789e;break;
    case 0x789e:call(0x7328,0x78a1);break;
    case 0x78a1:s.bc=(s.bc&0xff00)|dec(s.bc&255);if(s.f&0x40){s.hl=pop();s.pc=pop();}else s.pc=0x7877;break;
    default:throw new RangeError('Unsupported BASIC KEY LIST entry');
  }
  return s;
}
