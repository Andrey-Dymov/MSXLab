// BASIC $44A2–$44B3 and $44FA–$4513: lookup one-character tokens or
// preserve an ordinary character. The special-character table is read from ROM.
export function processBasicSpecialCharacter(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x44a2,0x44fa,0x4509].includes(s.pc))throw new RangeError('Unsupported special character entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x44a2){
    s.de=0x3d25;let found=false;
    for(let i=0;i<maxSteps;i++){
      s.de=(s.de+1)&65535;s.a=read(s.de)&0x7f;s.f=logical(s.a)|0x10;
      if(s.a===0){s.pc=0x44fa;found=true;break;}
      s.de=(s.de+1)&65535;s.f=cp(s.a,read(s.hl));s.a=read(s.de);
      if(s.f&0x40){s.pc=0x4509;found=true;break;}
    }
    if(!found)throw new Error('Special character table exceeded maxSteps');
  }
  if(s.pc===0x44fa){
    s.a=read(s.hl);s.f=cp(s.a,0x20);
    if(s.f&1){s.f=cp(s.a,9);if(!(s.f&0x40)){s.f=cp(s.a,10);if(!(s.f&0x40))s.a=0x20;}}
    s.pc=0x4509;
  }
  if(s.pc===0x4509){
    push((s.a<<8)|s.f);const old=read(0xf665);s.a=(old+1)&255;
    s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
    if(s.a!==0){const previous=s.a;s.a=(s.a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((previous&15)===0?0x10:0)|(previous===0x80?4:0)|2;}
    s.pc=0x43c8;return s;
  }
  throw new RangeError('Unsupported special character entry');
}
