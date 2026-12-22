// BASIC $406F–$409A and shared tail $409E–$40A3. Stops before stack reset $62F0.
// H_ERRO is machine-owned; default RET is supported, custom hooks require a callback.
export function enterBasicError(memory, registers, { onErrorHook } = {}) {
  const state = { ...registers };
  for (const [k,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]]) {
    if (!Number.isInteger(state[k]) || state[k]<0 || state[k]>max) throw new RangeError(`${k} out of range`);
  }
  const read = p => memory.read(p & 0xffff);
  const write = (p,v) => memory.write(p & 0xffff,v & 255);
  const word = p => read(p) | read(p+1)<<8;
  const setWord = (p,v) => {write(p,v);write(p+1,v>>>8);};
  state.sp=(state.sp-1)&65535;write(state.sp,0x40);
  state.sp=(state.sp-1)&65535;write(state.sp,0x72);
  if (onErrorHook) onErrorHook(memory,state);
  else if (read(0xffb1)!==0xc9) throw new Error('H_ERRO requires a machine hook');
  const returnAddress=word(state.sp);state.sp=(state.sp+2)&65535;
  if(returnAddress!==0x4072) throw new Error('H_ERRO changed its return address');
  state.a=0;state.f=0x44;write(0xf87c,0);
  state.hl=word(0xf419);
  if(state.hl!==0) {state.a=read(0xf41b);write(state.hl,state.a);state.hl=0;setWord(0xf419,0);}
  state.iff1=true;state.iff2=true;
  state.hl=word(0xf41c);setWord(0xf6b3,state.hl);
  const previous=(state.hl>>>8)&(state.hl&255), result=(previous+1)&255;
  state.a=result;
  state.f=(result&0xa8)|(result===0?0x40:0)|((previous&15)===15?0x10:0)|(previous===0x7f?4:0);
  if(result!==0) setWord(0xf6b5,state.hl);
  state.bc=0x40a4;state.hl=word(0xf6b1);state.pc=0x62f0;
  return state;
}
