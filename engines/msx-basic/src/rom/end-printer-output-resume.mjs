// BASIC $731F–$7322 and continuations $7312–$731B. Enter after BIOS LPTOUT returned.
export function resumeEndPrinterOutput(memory, registers) {
  const state={...registers};
  for(const [name,max] of [['sp',65535],['a',255],['f',255]])if(!Number.isInteger(state[name])||state[name]<0||state[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=value=>{state.sp=(state.sp-1)&65535;write(state.sp,value>>>8);state.sp=(state.sp-1)&65535;write(state.sp,value);};
  const pop=()=>{const v=read(state.sp)|(read(state.sp+1)<<8);state.sp=(state.sp+2)&65535;return v;};
  if(state.f&1){state.pc=0x73b2;return state;}
  state.pc=pop();
  if(state.pc===0x7312){state.a=10;push(0x7317);push(0x731f);state.pc=0x00a5;}
  else if(state.pc===0x7317){state.a=0;state.f=0x44;write(0xf415,0);state.pc=pop();}
  return state;
}
