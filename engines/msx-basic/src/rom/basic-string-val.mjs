// BASIC $68BB–$68E2: prepare a string for numeric parsing and restore its end.
export function stepBasicStringVal(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x68bb:call(0x6803,0x68be);break;
    case 0x68be:{if(s.f&0x40){s.pc=0x4fcf;break;}s.de=(s.de&0xff00)|s.a;s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;push(s.hl);const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=(read(s.hl)<<8)|(s.bc&255);write(0xf419,s.hl);write(0xf41a,s.hl>>>8);s.a=s.bc>>>8;write(0xf41b,s.a);write(s.hl,s.de>>>8);const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.bc);s.hl=(s.hl-1)&65535;call(0x0010,0x68d6);break;}
    case 0x68d6:call(0x3299,0x68d9);break;
    case 0x68d9:s.hl=0;write(0xf419,0);write(0xf41a,0);s.bc=pop();s.hl=pop();write(s.hl,s.bc>>>8);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC VAL entry');
  }
  return s;
}
