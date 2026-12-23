// BASIC $7014–$703E: cassette binary header and memory-loading stages.
export function stepBasicTapeLoad(memory, registers) {
  const s={...registers},write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x7014:s.bc=(s.bc&0xff00)|0xd0;call(0x70b8,0x7019);break;
    case 0x7019:call(0x72e9,0x701c);break;
    case 0x701c:s.bc=pop();call(0x700b,0x7020);break;
    case 0x7020:add(s.bc);[s.de,s.hl]=[s.hl,s.de];call(0x700b,0x7025);break;
    case 0x7025:add(s.bc);push(s.hl);call(0x700b,0x702a);break;
    case 0x702a:write(0xfcbf,s.hl);write(0xfcc0,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.de=pop();s.pc=0x702f;break;
    case 0x702f:call(0x72d4,0x7032);break;
    case 0x7032:write(s.hl,s.a);call(0x0020,0x7034);break;
    case 0x7034:if(s.f&0x40)s.pc=0x7039;else{s.hl=(s.hl+1)&65535;s.pc=0x702f;}break;
    case 0x7039:call(0x00e7,0x703c);break;
    case 0x703c:s.pc=0x6ef4;break;
    default:throw new RangeError('Unsupported BASIC tape load entry');
  }
  return s;
}
