// BASIC $7331–$7346: reset output position after CR. ISFLIO is BIOS-owned;
// resume at $7334 after that call returns with its flags.
export function resetBasicOutputPosition(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x7331){push(0x7334);s.pc=0x014a;return s;}
  if(s.pc!==0x7334)throw new RangeError('Unsupported output-position entry');
  if(!(s.f&0x40)){s.a=0;s.f=0x44;s.pc=pop();return s;}
  s.a=read(0xf416);
  let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);
  if(s.a===0)write(0xf661,s.a);else{s.a=0;s.f=0x44;write(0xf415,0);}
  s.pc=pop();return s;
}
