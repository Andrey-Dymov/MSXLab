// BASIC $4110–$411D. OUTDO, message printing and line-number printing
// are separate operations; resume at $4113, $4116 or $411D respectively.
export function stepBasicErrorPrint(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4110){s.a=7;push(0x4113);s.pc=0x0018;return s;}
  if(s.pc===0x4113){push(0x4116);s.pc=0x6678;return s;}
  if(s.pc===0x4116){
    s.hl=pop();const previous=(s.hl>>>8)&(s.hl&255),result=(previous+1)&255;
    s.a=result;s.f=(result&0xa8)|(result===0?0x40:0)|((previous&15)===15?0x10:0)|(previous===0x7f?4:0);
    if(result!==0){push(0x411d);s.pc=0x340a;return s;}
    s.pc=0x411d;
  }
  if(s.pc===0x411d){s.a=0xc1;s.pc=0x411f;return s;}
  throw new RangeError('Unsupported error print entry');
}
