// BASIC $7A2D–$7A47: select the cassette timing profile for SCREEN and SAVE.
export function tapeSpeedProfileAddress(speed) {
  if (speed !== 1 && speed !== 2) throw new RangeError('Tape speed must be 1 or 2');
  return speed === 1 ? 0xf3fc : 0xf401;
}
export function stepBasicTapeSpeed(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x7a2d:push(0x7a30);s.pc=0x521c;break;
    case 0x7a30:{const speed=s.a,n=(s.a-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((s.a&15)===0?0x10:0)|(s.a===0x80?4:0)|2;s.a=n;cp(2);if(!(s.f&1)){s.pc=0x475a;break;}push(s.hl);s.bc=5;s.f=logic(s.a)|0x10;s.hl=tapeSpeedProfileAddress(speed);if(s.a){const a=0xf3fc,sum=a+5;s.f=(s.f&0xc4)|((sum>>>8)&0x28)|(((a&0xfff)+5>0xfff)?0x10:0)|(sum>65535?1:0);}s.de=0xf406;let value=0;for(let i=0;i<5;i++){value=read(s.hl);write(s.de,value);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;}s.bc=0;s.f&=0xc1;s.hl=pop();s.pc=pop();break;}
    default:throw new RangeError('Unsupported BASIC tape speed entry');
  }
  return s;
}
