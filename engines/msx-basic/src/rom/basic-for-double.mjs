// BASIC FOR, double-precision branch $458B–$45C1.
// Expression evaluation, DAC conversion/copy and sign analysis are boundaries.
export function stepBasicForDouble(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const reserve=()=>{const a=0xfff8,sum=a+s.sp;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(s.sp&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.sp=s.hl;};
  switch(s.pc){
    case 0x458b:call(0x303a,0x458e);break;
    case 0x458e:s.de=pop();reserve();push(s.de);call(0x2f10,0x4598);break;
    case 0x4598:s.hl=pop();s.a=read(s.hl);cp(0xdc);s.de=0x2d1b;s.a=1;if(!(s.f&0x40))s.pc=0x45b2;else call(0x0010,0x45a4);break;
    case 0x45a4:call(0x4c64,0x45a7);break;
    case 0x45a7:push(s.hl);call(0x303a,0x45ab);break;
    case 0x45ab:call(0x2e71,0x45ae);break;
    case 0x45ae:s.de=0xf7f6;s.hl=pop();s.pc=0x45b2;break;
    case 0x45b2:s.bc=s.hl;reserve();push((s.a<<8)|s.f);push(s.bc);call(0x2ef3,0x45be);break;
    case 0x45be:s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}s.pc=0x45ef;break;
    default:throw new RangeError('Unsupported BASIC FOR double entry');
  }
  return s;
}
