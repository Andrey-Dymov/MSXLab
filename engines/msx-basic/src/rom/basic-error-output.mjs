// BASIC $40D3–$40F0 and $7323–$7327. Resume at $40D9 after a
// newline or $40DF after H_ERRP. Stops before those external operations.
export function prepareBasicErrorOutput(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=value=>{s.sp=(s.sp-1)&65535;write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;write(s.sp,value);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x7323){s.a=read(0xf661);s.f=logical(s.a);if(s.a===0)s.pc=pop();else s.pc=0x7328;return s;}
  if(s.pc===0x40d3){
    s.a=0;s.f=0x44;write(s.hl,0);s.de=(s.de&0xff00)|(s.bc&255);
    push(0x40d9);s.a=read(0xf661);s.f=logical(s.a);
    if(s.a!==0){s.pc=0x7328;return s;}
    s.pc=pop();
  }
  if(s.pc===0x40d9){s.hl=0x3d75;push(0x40df);s.pc=0xfefd;return s;}
  if(s.pc===0x40df){
    s.a=s.de&255;s.f=cp(s.a,60);
    if(s.a<60){s.f=cp(s.a,50);if(s.a<50){s.f=cp(s.a,26);if(s.a<26){s.pc=0x40f1;return s;}s.a=47;}}
    else s.a=47;
    const old=s.a,result=(old-24)&255;s.f=(result&0xa8)|(result===0?0x40:0)|((old^24^result)&0x10)|(((old^24)&(old^result)&0x80)?4:0)|2|(old<24?1:0);
    s.a=result;s.de=(s.de&0xff00)|result;s.pc=0x40f1;return s;
  }
  throw new RangeError('Unsupported error output entry');
}
