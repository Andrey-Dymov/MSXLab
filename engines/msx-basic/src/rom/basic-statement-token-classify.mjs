// BASIC $43A2–$43B4 and $43C4–$43CB. The table $43B5–$43C3
// is read from the machine ROM; H_NTFN is supplied by the environment.
export function classifyBasicStatementToken(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x43c8){write(0xf665,s.a);const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x43cc;return s;}
  if(s.pc===0x43a2){s.hl=(s.hl-1)&65535;s.pc=0x43a3;}
  if(s.pc===0x43a3){push((s.a<<8)|s.f);push(0x43a7);s.pc=0xff2f;return s;}
  if(s.pc!==0x43a7)throw new RangeError('Unsupported statement token entry');
  s.de=0x43b5;s.bc=(s.bc&0xff00)|s.a;
  for(let i=0;i<maxSteps;i++){
    s.a=read(s.de);s.f=logical(s.a);
    if(s.a===0){s.a=0;s.f=0x44;write(0xf665,0);const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x43cc;return s;}
    s.de=(s.de+1)&65535;s.f=cp(s.a,s.bc&255);
    if(s.f&0x40){s.a=1;write(0xf665,1);const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x43cc;return s;}
  }
  throw new Error('Statement token table exceeded maxSteps');
}
