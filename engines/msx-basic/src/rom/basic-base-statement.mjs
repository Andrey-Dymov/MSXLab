// BASIC BASE statement $7B5A–$7BA2; expression conversion and VDP BIOS are boundaries.
export function stepBasicBaseStatement(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);s.a=v;};
  const addHL=v=>{const a=s.hl,sum=a+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const exchangeStack=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  switch(s.pc){
    case 0x7b5a:s.a=0x13;call(0x7c08,0x7b5f);break;
    case 0x7b5f:s.de&=255;push(s.de);call(0x0008,0x7b63);break;
    case 0x7b64:call(0x4c64,0x7b67);break;
    case 0x7b67:exchangeStack();push(s.hl);call(0x7bfe,0x7b6c);break;
    case 0x7b6c:s.bc=s.hl;s.hl=pop();s.a=s.hl&255;push((s.a<<8)|s.f);addHL(s.hl);[s.de,s.hl]=[s.hl,s.de];s.hl=0x7ba3;addHL(s.de);s.a=(s.bc&255)&read(s.hl);s.f=logic(s.a)|0x10;if(!s.a){s.hl=(s.hl+1)&65535;s.a=(s.bc>>>8)&read(s.hl);s.f=logic(s.a)|0x10;}s.pc=0x7b7e;break;
    case 0x7b7e:if(!(s.f&0x40)){s.pc=0x475a;break;}s.hl=0xf3b3;addHL(s.de);write(s.hl,s.bc);s.hl=(s.hl+1)&65535;write(s.hl,s.bc>>>8);{const af=pop();s.a=af>>>8;s.f=af&255;}s.de=(s.de&0xff00)|255;s.pc=0x7b8b;break;
    case 0x7b8b:do{s.de=(s.de&0xff00)|inc(s.de&255);sub(5);}while(!(s.f&1));s.a=read(0xfcaf);cp(s.de&255);if(s.f&0x40)call(0x7b99,0x7b97);else s.pc=0x7b97;break;
    case 0x7b97:s.hl=pop();s.pc=pop();break;
    case 0x7b99:s.a=dec(s.a);s.pc=(s.f&0x80)?0x0078:(s.f&0x40)?0x007e:0x0081;break;
    default:throw new RangeError('Unsupported BASIC BASE statement entry');
  }
  return s;
}
