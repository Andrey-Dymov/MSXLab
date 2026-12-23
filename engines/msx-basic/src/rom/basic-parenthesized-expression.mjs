// BASIC $4C62 and $4E87–$4E9A: parenthesized expression and unary minus.
// Inline syntax parameters $4C63/$4E8B are data; callees are boundaries.
export function stepBasicParenthesizedExpression(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4c5f){push(0x4c60);s.pc=0x0008;return s;}
  if(s.pc===0x4c61){s.bc=0x28cf;s.pc=0x4c64;return s;}
  if(s.pc===0x4c62){push(0x4c63);s.pc=0x0008;return s;}
  if(s.pc===0x4e87){push(0x4e8a);s.pc=0x4c62;return s;}
  if(s.pc===0x4e8a){push(0x4e8b);s.pc=0x0008;return s;}
  if(s.pc===0x4e8c){s.pc=pop();return s;}
  if(s.pc===0x4e8d){s.de=(0x7d00)|(s.de&255);push(0x4e92);s.pc=0x4c67;return s;}
  if(s.pc===0x4e92){s.hl=read(0xf6bc)|(read(0xf6bd)<<8);push(s.hl);push(0x4e99);s.pc=0x2e86;return s;}
  if(s.pc===0x4e99){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported parenthesized expression entry');
}
