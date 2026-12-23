// BASIC $6AB7–$6AFA: parse OPEN filename, mode and channel.
export function stepBasicOpenStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6ab7:s.bc=0x4aff;push(s.bc);call(0x6a0e,0x6abe);break;
    case 0x6abe:s.a=read(s.hl);cp(0x82);s.de=(s.de&0xff00)|4;if(!(s.f&0x40))s.pc=0x6ae4;else call(0x0010,0x6ac6);break;
    case 0x6ac6:cp(0x85);s.de=(s.de&0xff00)|1;if(s.f&0x40)s.pc=0x6ae3;else{cp(0x9c);s.pc=(s.f&0x40)?0x6adc:0x6ad0;}break;
    case 0x6ad0:call(0x0008,0x6ad1);break;
    case 0x6ad2:call(0x0008,0x6ad3);break;
    case 0x6ad4:call(0x0008,0x6ad5);break;
    case 0x6ad6:call(0x0008,0x6ad7);break;
    case 0x6ad8:s.de=(s.de&0xff00)|8;s.pc=0x6ae4;break;
    case 0x6adc:call(0x0010,0x6add);break;
    case 0x6add:call(0x0008,0x6ade);break;
    case 0x6adf:s.de=(s.de&0xff00)|2;s.pc=0x6ae4;break;
    case 0x6ae3:call(0x0010,0x6ae4);break;
    case 0x6ae4:call(0x0008,0x6ae5);break;
    case 0x6ae6:call(0x0008,0x6ae7);break;
    case 0x6ae8:push(s.de);s.a=read(s.hl);cp(0x23);if(s.f&0x40)call(0x4666,0x6aef);else call(0x521c,0x6af2);break;
    case 0x6aef:call(0x521c,0x6af2);break;
    case 0x6af2:s.f=logic(s.a);if(!s.a)s.pc=0x6e7d;else call(0xfe58,0x6af9);break;
    case 0x6af9:s.de=(s.de&0xff00)|0xd5;s.pc=0x6afb;break;
    default:throw new RangeError('Unsupported BASIC OPEN parsing entry');
  }
  return s;
}
