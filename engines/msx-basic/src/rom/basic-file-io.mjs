// BASIC $6C2A–$6C86: FILES and random/sequential device dispatch stages.
export function stepBasicFileIo(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6c2a:s.a=1;write(0xf416,s.a);call(0xfe7b,0x6c32);break;
    case 0x6c2f:call(0xfe7b,0x6c32);break;
    case 0x6c32:s.pc=0x475a;break;
    case 0x6c35:push((s.a<<8)|s.f);call(0x6a9e,0x6c39);break;
    case 0x6c39:if(s.f&1)s.pc=0x6c41;else call(0xfe80,0x6c3e);break;
    case 0x6c3e:case 0x6c54:s.pc=0x6e6b;break;
    case 0x6c41:s.de=pop();s.bc=pop();s.a=4;s.pc=0x6f8f;break;
    case 0x6c48:push(s.hl);push(s.de);push(s.bc);push((s.a<<8)|s.f);call(0x6c62,0x6c4f);break;
    case 0x6c4f:if(!(s.f&1))s.pc=0x6c57;else call(0xfe85,0x6c54);break;
    case 0x6c57:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);s.bc=(s.bc&0xff00)|s.a;s.a=6;call(0x6f8f,0x6c5f);break;}
    case 0x6c5f:s.pc=0x72ff;break;
    case 0x6c62:push(s.de);s.de=read(0xf864)|(read(0xf865)<<8);s.hl=4;{const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);}s.a=read(s.hl);s.hl=s.de;s.de=pop();cp(9);s.pc=pop();break;
    case 0x6c71:push(s.hl);
    case 0x6c72:push(s.de);push(s.bc);call(0x6c62,0x6c77);break;
    case 0x6c77:if(!(s.f&1))s.pc=0x6c7f;else call(0xfe8a,0x6c7c);break;
    case 0x6c7c:s.pc=0x6e80;break;
    case 0x6c7f:s.a=8;call(0x6f8f,0x6c84);break;
    case 0x6c84:s.pc=0x7300;break;
    default:throw new RangeError('Unsupported BASIC file I/O entry');
  }
  return s;
}
