// BASIC $7328–$7330: call H_CRDO and emit CR/LF via BIOS OUTDO.
// Machine and hook calls are explicit boundaries; resume at their return PC.
export function stepBasicNewlineOutput(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const push=value=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,value&255);};
  if(s.pc===0x7328){push(0x732b);s.pc=0xfee9;return s;}
  if(s.pc===0x732b){s.a=13;push(0x732e);s.pc=0x0018;return s;}
  if(s.pc===0x732e){s.a=10;push(0x7331);s.pc=0x0018;return s;}
  throw new RangeError('Unsupported newline output entry');
}
