// BASIC $68E3–$68EA: check closing parenthesis and restore slice arguments.
export function stepBasicStringSliceArguments(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x68e3){[s.de,s.hl]=[s.hl,s.de];push(0x68e5);s.pc=0x0008;return s;}
  if(s.pc===0x68e6){s.bc=pop();s.de=pop();push(s.bc);s.bc=((s.de&255)<<8)|(s.bc&255);s.pc=pop();return s;}
  throw new RangeError('Unsupported BASIC string slice argument entry');
}
