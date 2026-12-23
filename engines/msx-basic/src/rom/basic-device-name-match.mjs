// BASIC $6F4A–$6F75: compare a device prefix with the internal name table.
export function stepBasicDeviceNameMatch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6f4a:call(0x4ea9,0x6f4d);break;
    case 0x6f4d:push(s.bc);s.bc=(s.a<<8)|(s.bc&255);s.a=read(s.de);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;cp(s.bc>>>8);s.bc=pop();if(!(s.f&0x40)){s.pc=0x6f63;break;}s.bc=(s.bc&0xff00)|dec(s.bc&255);s.pc=(s.f&0x40)?0x6f59:0x6f4a;break;
    case 0x6f59:s.a=read(s.de);s.f=logic(s.a);if(!(s.f&0x80)){s.pc=0x6f63;break;}s.hl=pop();s.hl=pop();s.de=pop();s.f=logic(s.a);s.pc=pop();break;
    case 0x6f63:s.f=logic(s.a);s.pc=(s.f&0x80)?0x6f59:0x6f67;break;
    case 0x6f67:for(let i=0;i<65536;i++){const a=read(s.de),d=a+a;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^a^d)&0x10)|((~(a^a)&(a^s.a)&0x80)?4:0)|(d>255?1:0);s.de=(s.de+1)&65535;if(s.f&1){s.bc=(s.bc&0xff00)|(s.bc>>>8);s.hl=pop();push(s.hl);s.a=read(s.de);s.f=logic(s.a);s.pc=s.a?0x6f4a:0x55f8;return s;}}throw Error('Device name table scan exceeded address space');
    default:throw new RangeError('Unsupported BASIC device name match entry');
  }
  return s;
}
