// BASIC $4AFF–$4B0D. H_FINP is supplied by the machine environment.
export function restoreScreenOutput(memory, registers, { onFinishInputHook } = {}) {
  const state={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['a',255],['f',255]]) {
    if(!Number.isInteger(state[name]) || state[name]<0 || state[name]>max)throw new RangeError(`${name} out of range`);
  }
  const read=p=>memory.read(p&65535);
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=value=>{state.sp=(state.sp-1)&65535;write(state.sp,value>>>8);state.sp=(state.sp-1)&65535;write(state.sp,value);};
  const pop=()=>{const v=read(state.sp)|(read(state.sp+1)<<8);state.sp=(state.sp+2)&65535;return v;};
  push(0x4b02);
  if(onFinishInputHook)onFinishInputHook(memory,state);
  else if(read(0xff5c)!==0xc9)throw new Error('H_FINP requires a machine hook');
  if(pop()!==0x4b02)throw new Error('H_FINP changed its return address');
  state.a=0;state.f=0x44;write(0xf416,0);
  push(state.hl);state.hl=0;write(0xf864,0);write(0xf865,0);state.hl=pop();
  state.pc=pop();return state;
}
