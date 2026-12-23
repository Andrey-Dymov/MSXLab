// BASIC $6B5B–$6BA2: LOAD/RUN/MERGE file setup and mode selection.
export function stepBasicLoadRun(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const scf=()=>{s.f=(s.f&0xc4)|1;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  switch(s.pc){
    case 0x6b5b:scf();s.de=0xaff6;push((s.a<<8)|s.f);call(0x6a0e,0x6b63);break;
    case 0x6b5d:s.a|=0xaf;s.f=logic(s.a);push((s.a<<8)|s.f);call(0x6a0e,0x6b63);break;
    case 0x6b5e:s.a=0;s.f=0x44;push((s.a<<8)|s.f);call(0x6a0e,0x6b63);break;
    case 0x6b63:call(0xfe67,0x6b66);break;
    case 0x6b66:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);if(s.f&0x40){s.pc=0x6b76;break;}s.a=read(s.hl);[s.a,s.f]=sub(s.a,0x2c);s.f=logic(s.a);if(s.a)s.pc=0x6b76;else call(0x0010,0x6b71);break;}
    case 0x6b71:call(0x0008,0x6b72);break;
    case 0x6b73:{const af=pop();s.a=af>>>8;s.f=af&255;scf();push((s.a<<8)|s.f);s.pc=0x6b76;break;}
    case 0x6b76:push((s.a<<8)|s.f);s.a=0;s.f=0x44;s.de=(s.de&0xff00)|1;call(0x6afa,0x6b7d);break;
    case 0x6b7d:{s.hl=read(0xf864)|(read(0xf865)<<8);s.bc=7;const old=s.hl,sum=old+7;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+7>0xfff)?0x10:0)|(sum>65535?1:0);let af=pop();s.a=af>>>8;s.f=af&255;s.a=(s.f&1)?0x81:1;s.f=logic(s.a);write(0xf87c,s.a);af=pop();s.a=af>>>8;s.f=af&255;push(af);s.a=(s.f&1)?255:0;write(0xf866,s.a);s.a=read(s.hl);s.f=logic(s.a);if(s.f&0x80){s.pc=0x6bd4;break;}af=pop();s.a=af>>>8;s.f=af&255;if(!(s.f&0x40))call(0x6287,0x6b9c);else s.pc=0x6b9c;break;}
    case 0x6b9c:s.a=0;s.f=0x44;call(0x6aaa,0x6ba0);break;
    case 0x6ba0:s.pc=0x4134;break;
    default:throw new RangeError('Unsupported BASIC LOAD/RUN entry');
  }
  return s;
}
