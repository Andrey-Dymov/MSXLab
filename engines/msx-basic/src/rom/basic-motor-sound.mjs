// BASIC MOTOR/SOUND $73B7–$73E3; cassette motor and PSG are BIOS boundaries.
const BIOS_STMOTR=0x00f3, BIOS_WRTPSG=0x0093;
export function stepBasicMotorSound(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);s.a=v;};
  switch(s.pc){
    case 0x73b7:s.de=(s.de&0xff00)|255;if(s.f&0x40){s.pc=0x73c6;break;}sub(0xeb);s.de=(s.de&0xff00)|s.a;if(s.f&0x40)s.pc=0x73c5;else call(0x0008,0x73c1);break;
    case 0x73c2:s.de=(s.de&0xff00)|1;s.a=0xd7;s.pc=0x73c6;break;
    case 0x73c5:call(0x0010,0x73c6);break;
    case 0x73c6:s.a=s.de&255;s.pc=BIOS_STMOTR;break;
    case 0x73ca:call(0x521c,0x73cd);break;
    case 0x73cd:cp(14);if(!(s.f&1)){s.pc=0x475a;break;}push((s.a<<8)|s.f);call(0x0008,0x73d4);break;
    case 0x73d5:call(0x521c,0x73d8);break;
    case 0x73d8:{const af=pop();s.a=af>>>8;s.f=af&255;cp(7);if(s.f&0x40)s.de=(s.de&0xff00)|((s.de&0x3f)|0x80);s.pc=0x73e1;break;}
    case 0x73e1:s.pc=BIOS_WRTPSG;break;
    default:throw new RangeError('Unsupported BASIC MOTOR/SOUND entry');
  }
  return s;
}
