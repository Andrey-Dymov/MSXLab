// BASIC $6A0E–$6A69: parse and pad an 8.3-style BASIC file specification.
export function stepBasicFilename(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  for(let i=0;i<2048;i++)switch(s.pc){
    case 0x6a0e:call(0x4c64,0x6a11);return s;
    case 0x6a11:push(s.hl);call(0x67d0,0x6a15);return s;
    case 0x6a15:s.a=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=0x6e6b;return s;}s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|(s.de&255);s.de=(s.de&0xff00)|s.a;call(0x6f15,0x6a22);return s;
    case 0x6a22:push((s.a<<8)|s.f);s.bc=0xf866;s.de=0x0b00|(s.de&255);s.de=(s.de&0xff00)|inc(s.de&255);s.pc=0x6a29;break;
    case 0x6a29:s.de=(s.de&0xff00)|dec(s.de&255);if(s.f&0x40){s.pc=0x6a61;break;}s.a=read(s.hl);cp(0x20);if(s.f&1){s.pc=0x6e6b;return s;}cp(0x2e);if(s.f&0x40){s.pc=0x6a4d;break;}write(s.bc,s.a);s.bc=(s.bc+1)&65535;s.hl=(s.hl+1)&65535;s.de=(dec(s.de>>>8)<<8)|(s.de&255);s.pc=(s.f&0x40)?0x6a3b:0x6a29;break;
    case 0x6a3b:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);s.de=(s.a<<8)|(s.de&255);s.a=read(0xf866);s.a=inc(s.a);if(s.f&0x40){s.pc=0x6e6b;return s;}const last=pop();s.a=last>>>8;s.f=last&255;s.hl=pop();s.pc=pop();return s;}
    case 0x6a47:s.pc=0x6e6b;return s;
    case 0x6a4a:s.hl=(s.hl+1)&65535;s.pc=0x6a29;break;
    case 0x6a4d:s.a=s.de>>>8;cp(11);if(s.f&0x40){s.pc=0x6e6b;return s;}cp(3);if(s.f&1){s.pc=0x6e6b;return s;}if(s.f&0x40){s.pc=0x6a4a;break;}s.a=0x20;write(s.bc,s.a);s.bc=(s.bc+1)&65535;s.de=(dec(s.de>>>8)<<8)|(s.de&255);break;
    case 0x6a61:s.a=0x20;write(s.bc,s.a);s.bc=(s.bc+1)&65535;s.de=(dec(s.de>>>8)<<8)|(s.de&255);if(s.f&0x40)s.pc=0x6a3b;break;
    default:throw new RangeError('Unsupported BASIC filename entry');
  }
  throw Error('BASIC filename parsing exceeded limit');
}
