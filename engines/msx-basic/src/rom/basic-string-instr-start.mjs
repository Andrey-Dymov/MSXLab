import { getValueType } from './value-type.mjs';
// BASIC $68EB–$6927: INSTR argument parsing and descriptor preparation.
export function stepBasicStringInstrStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x68eb:call(0x0010,0x68ec);break;
    case 0x68ec:call(0x4c62,0x68ef);break;
    case 0x68ef:push(0x68f0);Object.assign(s,getValueType(memory));if(pop()!==0x68f0)throw Error('GETYPR changed return address');s.a=1;push((s.a<<8)|s.f);if(s.f&0x40)s.pc=0x6906;else{const af=pop();s.a=af>>>8;s.f=af&255;call(0x521f,0x68f9);}break;
    case 0x68f9:s.f=logic(s.a);if(!s.a)s.pc=0x475a;else{push((s.a<<8)|s.f);call(0x0008,0x68ff);}break;
    case 0x6900:call(0x4c64,0x6903);break;
    case 0x6903:call(0x3058,0x6906);break;
    case 0x6906:call(0x0008,0x6907);break;
    case 0x6908:{push(s.hl);s.hl=read(0xf7f8)|(read(0xf7f9)<<8);const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;call(0x4c64,0x6910);break;}
    case 0x6910:call(0x0008,0x6911);break;
    case 0x6912:push(s.hl);call(0x67d0,0x6916);break;
    case 0x6916:[s.de,s.hl]=[s.hl,s.de];s.bc=pop();s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}push(s.bc);s.bc=0x3297;push(s.bc);s.bc=0x4fcf;push(s.bc);push((s.a<<8)|s.f);push(s.de);call(0x67d6,0x6928);break;
    default:throw new RangeError('Unsupported BASIC INSTR entry');
  }
  return s;
}
