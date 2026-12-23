// BASIC $69E4–$69F1: optional byte length and closing parenthesis.
export function stepBasicStringOptionalLength(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x69e4:{s.de=(s.de&0xff00)|255;const b=0x29,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&0x40)s.pc=0x69ef;else call(0x0008,0x69eb);break;}
    case 0x69ec:call(0x521c,0x69ef);break;
    case 0x69ef:call(0x0008,0x69f0);break;
    case 0x69f1:s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC optional string length entry');
  }
  return s;
}
