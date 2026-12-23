// BASIC extension hook dispatch $7C16–$7C75. Hook bodies remain external.
const FIRST_ENTRY = 0x7c16;
const LAST_ENTRY = 0x7c70;
const FIRST_HOOK = 0xfdef; // H_DSKO; successive documented hooks are five bytes apart.
const HOOK_STRIDE = 5;
const ILLEGAL_FUNCTION = 0x475a;
export function stepBasicExtensionHooks(memory, registers) {
  const s={...registers},write=(p,v)=>memory.write(p&65535,v&255);
  if(s.pc>=FIRST_ENTRY&&s.pc<=LAST_ENTRY&&(s.pc-FIRST_ENTRY)%HOOK_STRIDE===0){
    const index=(s.pc-FIRST_ENTRY)/HOOK_STRIDE;
    const returnAddress=s.pc+3;
    s.sp=(s.sp-1)&65535;write(s.sp,returnAddress>>>8);
    s.sp=(s.sp-1)&65535;write(s.sp,returnAddress);
    s.pc=FIRST_HOOK+index*HOOK_STRIDE;
  } else if(s.pc>=FIRST_ENTRY+3&&s.pc<LAST_ENTRY&&(s.pc-FIRST_ENTRY-3)%HOOK_STRIDE===0){
    s.pc=0x7c73;
  } else if(s.pc===0x7c73){
    s.pc=ILLEGAL_FUNCTION;
  } else throw new RangeError('Unsupported BASIC extension hook entry');
  return s;
}
