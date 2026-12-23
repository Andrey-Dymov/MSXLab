// BASIC STICK / TRIG, ROM $7940–$7959. BIOS input and DAC storage are boundaries.
export function stepBasicStickTrig(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x7940:call(0x521f,0x7943);break;
    case 0x7943:cp(3);if(!(s.f&1))s.pc=0x7951;else call(0x00d5,0x794a);break;
    case 0x794a:s.pc=0x7966;break;
    case 0x794c:call(0x521f,0x794f);break;
    case 0x794f:cp(5);s.pc=0x7951;break;
    case 0x7951:if(!(s.f&1))s.pc=0x475a;else call(0x00d8,0x7957);break;
    case 0x7957:s.pc=0x2e9a;break;
    case 0x7966:s.pc=0x4fcf;break;
    default:throw new RangeError('Unsupported BASIC STICK/TRIG entry');
  }
  return s;
}
