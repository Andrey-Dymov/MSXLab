// BASIC $517A–$5188: select a conversion-table entry and call $4F41.
// The converter itself is a boundary; resume at $5187 after it returns.
export function dispatchBasicTypeConversion(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x517a){push(s.hl);s.a&=7;let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4)|0x10;s.bc=s.a;s.hl=0x3d47+s.bc;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28);push(0x5187);s.pc=0x4f41;return s;}
  if(s.pc===0x5187){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported type conversion entry');
}
