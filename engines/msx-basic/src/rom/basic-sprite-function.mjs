// BASIC SPRITE$ function $7A84–$7AAE, with VRAM and BIOS as external boundaries.
const TEMP_STRING_ADDRESS = 0xf699;
export function stepBasicSpriteFunction(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x7a84:call(0x7a9f,0x7a87);break;
    case 0x7a87:push(s.hl);push(s.de);call(0x008a,0x7a8c);break;
    case 0x7a8c:s.bc=s.a;push(s.bc);call(0x6627,0x7a93);break;
    case 0x7a93:s.hl=read(TEMP_STRING_ADDRESS)|(read(TEMP_STRING_ADDRESS+1)<<8);[s.de,s.hl]=[s.hl,s.de];s.bc=pop();s.hl=pop();call(0x0059,0x7a9c);break;
    case 0x7a9c:s.pc=0x6654;break;
    case 0x7a9f:call(0x0010,0x7aa0);break;
    case 0x7aa0:call(0x0008,0x7aa1);break;
    case 0x7aa2:s.a=255;call(0x7c08,0x7aa7);break;
    case 0x7aa7:push(s.hl);s.a=s.de&255;call(0x0084,0x7aac);break;
    case 0x7aac:[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC SPRITE$ function entry');
  }
  return s;
}
