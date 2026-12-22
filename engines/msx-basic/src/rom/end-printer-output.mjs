// BASIC $7304–$7311 and $731C–$731E; stops before machine BIOS LPTOUT $00A5.
export function beginEndPrinterOutput(memory, registers) {
  const state={...registers};
  for(const [name,max] of [['sp',65535],['a',255],['f',255]])if(!Number.isInteger(state[name])||state[name]<0||state[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=value=>{state.sp=(state.sp-1)&65535;write(state.sp,value>>>8);state.sp=(state.sp-1)&65535;write(state.sp,value);};
  const pop=()=>{const v=read(state.sp)|(read(state.sp+1)<<8);state.sp=(state.sp+2)&65535;return v;};
  state.a=0;state.f=0x44;write(0xf416,0);state.a=read(0xf415);
  let bits=state.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}
  state.f=(state.a&0xa8)|(state.a===0?0x40:0)|(odd?0:4);
  if(!state.a){state.pc=pop();return state;}
  state.a=13;push(0x7312);push(0x731f);state.pc=0x00a5;return state;
}
