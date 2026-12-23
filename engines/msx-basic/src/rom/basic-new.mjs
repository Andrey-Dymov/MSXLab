// BASIC $6286–$6299: clear the program text for NEW.
export function stepBasicNew(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  switch(s.pc){
    case 0x6286:s.pc=(s.f&0x40)?0x6287:pop();break;
    case 0x6287:s.hl=word(0xf676);push(0x628d);s.pc=0x6439;break;
    case 0x628d:write(0xf6aa,s.a);write(0xf6a9,s.a);write(s.hl,s.a);s.hl=(s.hl+1)&65535;write(s.hl,s.a);s.hl=(s.hl+1)&65535;write(0xf6c2,s.hl);write(0xf6c3,s.hl>>>8);s.pc=0x629a;break;
    default:throw new RangeError('Unsupported BASIC NEW entry');
  }
  return s;
}
