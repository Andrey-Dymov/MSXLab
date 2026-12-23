// INPUT/READ assignment and continuation, BASIC $4BAA–$4C2E.
// Calls into parsing, I/O, type conversion and assignment remain boundaries.
export function inputStringDelimiters(character, fromData) {
  return character === 0x22 ? { first: character, second: character, rewind: false }
    : { first: fromData ? 0x3a : 0, second: 0x2c, rewind: true };
}

export function stepBasicInputAssignment(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), write = (p,v) => memory.write(p & 0xffff,v & 255);
  const push = v => { s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v); };
  const pop = () => { const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v; };
  const call = (p,ret) => { push(ret);s.pc=p; };
  const logic = a => {let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp = b => {const a=s.a,d=a-b,v=d&255;s.f=(v&128)|(b&40)|(v===0?64:0)|((a^b^d)&16)|(((a^b)&(a^v)&128)?4:0)|2|(d<0?1:0);};
  const add = b => {const a=s.a,d=a+b,v=d&255;s.f=(v&0xa8)|(v===0?64:0)|(((a&15)+(b&15)>15)?16:0)|((~(a^b)&(a^v)&128)?4:0)|(d>255?1:0);s.a=v;};
  const swapStack = () => {const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  switch(s.pc) {
    case 0x4baa: call(0x0008,0x4bab);break;
    case 0x4bac: call(0x5ea4,0x4baf);break;
    case 0x4baf: swapStack();push(s.de);s.a=read(s.hl);cp(0x2c);if(s.f&64)s.pc=0x4bd1;else{s.a=read(0xf6a6);s.pc=0x4bb9;}break;
    case 0x4bb9: s.f=logic(s.a);if(s.a)s.pc=0x4c40;else{s.a=0x3f;call(0x0018,0x4bc0);}break;
    case 0x4bc0: call(0x00b4,0x4bc3);break;
    case 0x4bc3: s.de=pop();s.bc=pop();if(s.f&1){s.pc=0x63fe;break;}s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl-1)&65535;s.f=logic(s.a);push(s.bc);if(s.f&64)s.pc=0x485a;else{push(s.de);s.pc=0x4bd1;}break;
    case 0x4bd1: call(0x014a,0x4bd4);break;
    case 0x4bd4: if(!(s.f&64)){s.pc=0x6d83;break;}call(0x0028,0x4bd8);break;
    case 0x4bd8: push((s.a<<8)|s.f);if(!(s.f&64)){s.pc=0x4bfd;break;}call(0x0010,0x4bdc);break;
    case 0x4bdc: {const character=s.a;s.de=(s.a<<8)|(s.de&255);s.bc=(s.a<<8)|(s.bc&255);cp(0x22);if(s.f&64)s.pc=0x4bee;else{s.a=read(0xf6a6);s.f=logic(s.a);const delimiters=inputStringDelimiters(character,s.a!==0);s.de=(delimiters.first<<8)|(s.de&255);s.pc=0x4beb;}break;}
    case 0x4beb: s.bc=(0x2c<<8)|(s.bc&255);s.hl=(s.hl-1)&65535;s.pc=0x4bee;break;
    case 0x4bee: call(0x6639,0x4bf1);break;
    case 0x4bf1: {const af=pop();s.a=af>>>8;s.f=af&255;add(3);[s.de,s.hl]=[s.hl,s.de];s.hl=0x4c05;swapStack();push(s.de);s.pc=0x4893;break;}
    case 0x4bfd: call(0x0010,0x4bfe);break;
    case 0x4bfe: s.bc=0x4bf1;push(s.bc);s.pc=0x3299;break;
    case 0x4c05: s.hl=(s.hl-1)&65535;call(0x0010,0x4c07);break;
    case 0x4c07: if(s.f&64){s.pc=0x4c0e;break;}cp(0x2c);s.pc=(s.f&64)?0x4c0e:0x4b4d;break;
    case 0x4c0e: swapStack();s.hl=(s.hl-1)&65535;call(0x0010,0x4c11);break;
    case 0x4c11: if(!(s.f&64)){s.pc=0x4baa;break;}s.de=pop();s.a=read(0xf6a6);s.f=logic(s.a);[s.de,s.hl]=[s.hl,s.de];if(s.a)s.pc=0x63de;else{push(s.de);call(0x014a,0x4c21);}break;
    case 0x4c21: if(!(s.f&64))s.pc=0x4c2b;else{s.a=read(s.hl);s.f=logic(s.a);s.pc=0x4c25;}break;
    case 0x4c25: s.hl=0x4c2f;if(!(s.f&64))call(0x6678,0x4c2b);else s.pc=0x4c2b;break;
    case 0x4c2b: s.hl=pop();s.pc=0x4aff;break;
    default: throw new RangeError('Unsupported BASIC INPUT/READ assignment entry');
  }
  return s;
}
