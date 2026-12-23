// BASIC $6D03–$6D47: LOC, LOF, EOF and FPOS dispatch.
export function stepBasicFileFunctions(memory, registers) {
  const s={...registers};
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x6d03:call(0xfe94,0x6d06);break;
    case 0x6d06:call(0x6a6a,0x6d09);break;
    case 0x6d09:if(s.f&0x40)s.pc=0x6d2b;else{s.a=10;if(s.f&1)s.pc=0x6d30;else call(0xfe99,0x6d12);}break;
    case 0x6d12:s.pc=0x6d36;break;
    case 0x6d14:call(0xfe94,0x6d17);break;
    case 0x6d17:call(0x6a6a,0x6d1a);break;
    case 0x6d1a:if(s.f&0x40)s.pc=0x6d2b;else{s.a=12;if(s.f&1)s.pc=0x6d30;else call(0xfe9e,0x6d23);}break;
    case 0x6d23:s.pc=0x6d36;break;
    case 0x6d25:call(0xfe94,0x6d28);break;
    case 0x6d28:call(0x6a6a,0x6d2b);break;
    case 0x6d2b:if(s.f&0x40){s.pc=0x6e77;break;}s.a=14;s.pc=0x6d30;break;
    case 0x6d30:if(s.f&1)s.pc=0x6f8f;else call(0xfea3,0x6d36);break;
    case 0x6d36:s.pc=0x6e80;break;
    case 0x6d39:call(0xfe94,0x6d3c);break;
    case 0x6d3c:call(0x6a6a,0x6d3f);break;
    case 0x6d3f:s.a=16;if(s.f&1)s.pc=0x6d30;else call(0xfea8,0x6d46);break;
    case 0x6d46:s.pc=0x6d36;break;
    default:throw new RangeError('Unsupported BASIC file function entry');
  }
  return s;
}
