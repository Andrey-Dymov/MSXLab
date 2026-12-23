import { getValueType } from './value-type.mjs';
// BASIC $6829–$6843: parse STRING$ count and character arguments.
export function stepBasicStringRepeatArguments(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x6829:call(0x0010,0x682a);break;
    case 0x682a:call(0x0008,0x682b);break;
    case 0x682c:call(0x521c,0x682f);break;
    case 0x682f:push(s.de);call(0x0008,0x6831);break;
    case 0x6832:call(0x4c64,0x6835);break;
    case 0x6835:call(0x0008,0x6836);break;
    case 0x6837:{const t=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=t;push(s.hl);push(0x683a);Object.assign(s,getValueType(memory));if(pop()!==0x683a)throw Error('GETYPR changed return address');s.pc=0x683a;break;}
    case 0x683a:if(s.f&0x40)s.pc=0x6841;else call(0x521f,0x683f);break;
    case 0x683f:s.pc=0x6844;break;
    case 0x6841:call(0x680f,0x6844);break;
    default:throw new RangeError('Unsupported STRING$ argument entry');
  }
  return s;
}
