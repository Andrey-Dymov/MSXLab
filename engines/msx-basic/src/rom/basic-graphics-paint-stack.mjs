// BASIC $5AC2–$5ADB: save a PAINT span on the interpreter stack.
export function stepBasicGraphicsPaintStack(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), word = p => read(p) | (read(p + 1) << 8);
  const write = (p,v) => memory.write(p & 0xffff,v & 255);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const logic = a => { let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return (a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0); };
  switch(s.pc) {
    case 0x5ac2: s.a=read(0xf954);s.bc=(s.bc&0xff00)|s.a;s.a=read(0xf955)|s.a;s.f=logic(s.a);if(!s.a){s.pc=pop();break;}s.a=read(0xf953);s.pc=0x5ace;
    case 0x5ace: s.bc=(s.a<<8)|(s.bc&255);push(0x5ad2);s.pc=0x0114;break;
    case 0x5ad2: s.bc=(s.bc&0xff00)|s.a;s.pc=0x5ad3;
    case 0x5ad3: { const top=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=top;push(s.bc);push(s.de);push(s.hl);s.bc=(s.bc&0xff00)|2;s.pc=0x625e;break; }
    default: throw new RangeError('Unsupported graphics PAINT stack entry');
  }
  return s;
}
