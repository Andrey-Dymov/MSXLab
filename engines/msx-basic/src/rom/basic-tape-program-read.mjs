// BASIC $715D–$7181: read or verify tokenized BASIC program bytes.
export function stepBasicTapeProgramRead(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  switch(s.pc){
    case 0x715d:call(0x72e9,0x7160);break;
    case 0x7160:{const carry=s.f&1;s.a=carry?0xff:0;s.f=carry?0xbb:0x42;s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.de=(s.a<<8)|(s.de&255);s.pc=0x7163;break;}
    case 0x7163:s.bc=0x0a00|(s.bc&255);s.pc=0x7165;break;
    case 0x7165:call(0x72d4,0x7168);break;
    case 0x7168:s.de=(s.de&0xff00)|s.a;call(0x6267,0x716c);break;
    case 0x716c:s.a=s.de&255;[s.a,s.f]=sub(s.a,read(s.hl));s.a&=s.de>>>8;s.f=logic(s.a)|0x10;if(s.a){s.pc=0x00e7;break;}write(s.hl,s.de&255);s.a=read(s.hl);s.f=logic(s.a);s.hl=(s.hl+1)&65535;if(s.a){s.pc=0x7163;break;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(s.bc>>>8){s.pc=0x7165;break;}s.bc=0xfffa;{const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);}s.a=0;s.f=0x44;s.pc=0x00e7;break;
    default:throw new RangeError('Unsupported BASIC tape program read entry');
  }
  return s;
}
