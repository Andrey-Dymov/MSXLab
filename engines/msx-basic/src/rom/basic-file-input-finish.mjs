import { getValueType } from './value-type.mjs';
// BASIC $6E0D–$6E6A: finish a file input field and convert its value.
export function stepBasicFileInputFinish(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=b=>{[,s.f]=sub(s.a,b,true);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6e0d:push(s.hl);cp(0x22);if(s.f&0x40){s.pc=0x6e16;break;}cp(0x20);s.pc=(s.f&0x40)?0x6e16:0x6e41;break;
    case 0x6e16:call(0x6c71,0x6e19);break;
    case 0x6e19:if(s.f&1){s.pc=0x6e41;break;}cp(0x20);if(s.f&0x40){s.pc=0x6e16;break;}cp(0x2c);if(s.f&0x40){s.pc=0x6e41;break;}cp(13);s.pc=(s.f&0x40)?0x6e27:0x6e30;break;
    case 0x6e27:call(0x6c71,0x6e2a);break;
    case 0x6e2a:if(s.f&1){s.pc=0x6e41;break;}cp(10);s.pc=(s.f&0x40)?0x6e41:0x6e30;break;
    case 0x6e30:s.bc=(s.bc&0xff00)|s.a;call(0x6c62,0x6e34);break;
    case 0x6e34:if(!(s.f&1))s.pc=0x6e3c;else call(0xfead,0x6e39);break;
    case 0x6e39:s.pc=0x6e80;break;
    case 0x6e3c:s.a=18;call(0x6f8f,0x6e41);break;
    case 0x6e41:s.hl=pop();s.pc=0x6e42;break;
    case 0x6e42:write(s.hl,0);s.hl=0xf55d;s.a=s.de&255;[s.a,s.f]=sub(s.a,0x20);if(s.f&0x40)s.pc=0x6e53;else{s.bc&=255;call(0x6638,0x6e51);}break;
    case 0x6e51:s.hl=pop();s.pc=pop();break;
    case 0x6e53:push(0x6e54);Object.assign(s,getValueType(memory));if(pop()!==0x6e54)throw Error('GETYPR changed return address');push((s.a<<8)|s.f);call(0x0010,0x6e56);break;
    case 0x6e56:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);if(s.f&1)call(0x3299,0x6e5b);else s.pc=0x6e5b;break;}
    case 0x6e5b:{const af=pop();s.a=af>>>8;s.f=af&255;if(!(s.f&1))call(0x3299,0x6e5f);else s.pc=0x6e5f;break;}
    case 0x6e5f:s.hl=pop();s.pc=pop();break;
    case 0x6e61:s.f=logic(s.a);if(!s.a){s.pc=pop();break;}write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(!(s.f&0x40))s.pc=pop();else{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x6e42;}break;
    default:throw new RangeError('Unsupported BASIC file input finish entry');
  }
  return s;
}
