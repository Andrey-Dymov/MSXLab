// BASIC $5B0B–$5B3D: negate DE and prepare the CIRCLE radius.
export function stepBasicGraphicsCircleStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x5b0b:[s.de,s.hl]=[s.hl,s.de];call(0x587b,0x5b0f);break;
    case 0x5b0f:[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    case 0x5b11:call(0x579c,0x5b14);break;
    case 0x5b14:call(0x0008,0x5b15);break;
    case 0x5b16:call(0x520f,0x5b19);break;
    case 0x5b19:push(s.hl);[s.de,s.hl]=[s.hl,s.de];writeWord(0xfcb3,s.hl);call(0x2f99,0x5b21);break;
    case 0x5b21:call(0x2fb2,0x5b24);break;
    case 0x5b24:s.bc=0x7040;s.de=0x0771;call(0x325c,0x5b2d);break;
    case 0x5b2d:call(0x2f8a,0x5b30);break;
    case 0x5b30:writeWord(0xf936,s.hl);s.a=0;s.f=0x44;write(0xf935,0);write(0xf941,0);s.hl=pop();call(0x584d,0x5b3e);break;
    default:throw new RangeError('Unsupported graphics CIRCLE entry');
  }
  return s;
}
