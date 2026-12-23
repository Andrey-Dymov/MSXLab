// BASIC PLAY(n) function $791B–$793F; MUSICF contains the three voice status bits.
const MUSICF = 0xfb3f;
export function stepBasicPlayFunction(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x791b:call(0x0010,0x791c);break;
    case 0x791c:s.a=3;call(0x7c08,0x7921);break;
    case 0x7921:push(s.hl);s.a=read(MUSICF);s.de=(s.de&0xff00)|dec(s.de&255);s.pc=(s.f&0x80)?0x7938:0x7929;break;
    case 0x7929:do{const carry=s.a&1;s.a=(s.a>>>1)|(carry<<7);s.f=(s.f&0xc4)|(s.a&0x28)|carry;s.de=(s.de&0xff00)|dec(s.de&255);}while(!(s.f&0x80));s.a=0;if(s.f&1)s.a=dec(s.a);s.pc=0x7933;break;
    case 0x7932:s.a=dec(s.a);s.pc=0x7933;break;
    case 0x7933:call(0x2e9a,0x7936);break;
    case 0x7936:s.hl=pop();s.pc=pop();break;
    case 0x7938:s.a&=7;s.f=logic(s.a)|0x10;if(s.a)s.a=255;s.pc=0x7933;break;
    default:throw new RangeError('Unsupported BASIC PLAY function entry');
  }
  return s;
}
