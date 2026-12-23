import { getValueType } from './value-type.mjs';
// BASIC $6D83–$6DC5: file-input type, variable and opening delimiter.
export function stepBasicFileInputStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x6d83:push(0x6d84);Object.assign(s,getValueType(memory));if(pop()!==0x6d84)throw Error('GETYPR changed return address');s.bc=0x4bf1;s.de=(s.f&0x40)?0x2c2c:0x2c20;s.pc=0x6da3;break;
    case 0x6d8f:s.bc=0x4aff;push(s.bc);call(0x6d55,0x6d96);break;
    case 0x6d96:call(0x5ea4,0x6d99);break;
    case 0x6d99:call(0x3058,0x6d9c);break;
    case 0x6d9c:push(s.de);s.bc=0x487b;s.a=0;s.f=0x44;s.de=0;s.pc=0x6da3;break;
    case 0x6da3:push((s.a<<8)|s.f);push(s.bc);push(s.hl);s.pc=0x6da6;break;
    case 0x6da6:call(0x6c71,0x6da9);break;
    case 0x6da9:if(s.f&1){s.pc=0x6e83;break;}cp(0x20);if(!(s.f&0x40)){s.pc=0x6db4;break;}{let d=inc(s.de>>>8);d=dec(d);s.de=(d<<8)|(s.de&255);}s.pc=(s.f&0x40)?0x6db4:0x6da6;break;
    case 0x6db4:cp(0x22);if(!(s.f&0x40)){s.pc=0x6dc6;break;}s.a=s.de&255;cp(0x2c);s.a=0x22;if(!(s.f&0x40)){s.pc=0x6dc6;break;}s.de=0x2222;call(0x6c71,0x6dc4);break;
    case 0x6dc4:s.pc=(s.f&1)?0x6e0d:0x6dc6;break;
    default:throw new RangeError('Unsupported BASIC file input entry');
  }
  return s;
}
