// BASIC $6192–$61CB: prepare and format a PRINT USING numeric value.
export function stepBasicPrintUsingNumber(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const add=b=>{const a=s.a,sum=a+b,v=sum&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|(((a&15)+(b&15)>15)?0x10:0)|((~(a^b)&(a^v)&0x80)?4:0)|(sum>255?1:0);};
  switch(s.pc){
    case 0x6192:s.a=s.de>>>8;s.hl=(s.hl-1)&65535;s.de=(s.de&0xff00)|inc(s.de&255);s.a&=8;s.f=logic(s.a)|0x10;if(s.a){s.pc=0x61ae;break;}s.de=(s.de&0xff00)|dec(s.de&255);s.a=s.bc>>>8;s.f=logic(s.a);if(!s.a){s.pc=0x61ae;break;}s.a=read(s.hl);[s.a,s.f]=sub(s.a,0x2d);if(s.f&0x40){s.pc=0x61a9;break;}{const [,f]=sub(s.a,0xfe,true);s.f=f;}if(!(s.f&0x40)){s.pc=0x61ae;break;}s.a=8;s.pc=0x61a9;break;
    case 0x61a9:add(4);add(s.de>>>8);s.de=(s.a<<8)|(s.de&255);s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);s.pc=0x61ae;break;
    case 0x61ae:s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}if(s.f&0x40){s.pc=0x61fe;break;}push(s.bc);push(s.de);call(0x4c64,0x61b7);break;
    case 0x61b7:s.de=pop();s.bc=pop();push(s.bc);push(s.hl);s.bc=((s.de&255)<<8)|(s.bc&255);s.a=s.bc>>>8;add(s.bc&255);{const [,f]=sub(s.a,0x19,true);s.f=f;}if(!(s.f&1)){s.pc=0x475a;break;}s.a=(s.de>>>8)|0x80;s.f=logic(s.a);call(0x3426,0x61c9);break;
    case 0x61c9:call(0x6678,0x61cc);break;
    default:throw new RangeError('Unsupported PRINT USING number entry');
  }
  return s;
}
