// BASIC $42B2–$42D8: initialise tokenization, inspect next byte, or finish.
// H_CRUN and the nonempty-token branch are separate operations.
export function stepBasicTokenizerBoundary(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x42b2){s.a=0;s.f=0x44;write(0xf665,0);write(0xf664,0);push(0x42bc);s.pc=0xff20;return s;}
  if(s.pc===0x42bc){s.bc=315;s.de=0xf41f;s.pc=0x42c2;}
  if(s.pc===0x42c2){
    s.a=read(s.hl);let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);
    if(s.a!==0){s.pc=0x42d9;return s;}s.pc=0x42c6;
  }
  if(s.pc===0x42c6){s.bc=(320-s.bc)&65535;s.hl=0xf41e;s.a=0;s.f=0x44;write(s.de,0);s.de=(s.de+1)&65535;write(s.de,0);s.de=(s.de+1)&65535;write(s.de,0);s.pc=pop();return s;}
  throw new RangeError('Unsupported tokenizer boundary entry');
}
