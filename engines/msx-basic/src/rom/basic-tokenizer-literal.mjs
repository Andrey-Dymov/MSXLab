import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
// BASIC $42E9–$4325: copy DATA/REM/quoted characters into KBUF.
// Stops at $42C2/$42C6/$42E9 or the BASIC buffer error $406F.
export function stepBasicTokenizerLiteral(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x42e9,0x4316,0x4318].includes(s.pc))throw new RangeError('Unsupported literal tokenizer entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const sub=(a,b)=>{const d=a-b,r=d&255;return {a:r,f:(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0)};};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const emit=ret=>{push(ret);Object.assign(s,writeBasicTokenByte(memory,s));return s.pc===ret;};
  for(let i=0;i<maxSteps;i++){
    if(s.pc===0x42e9){
      s.hl=(s.hl+1)&65535;push((s.a<<8)|s.f);s.f=cp(s.a,1);
      if(s.a===1){s.a=read(s.hl);s.f=logical(s.a);s.a=1;}
      if(!(s.f&0x40)&&!emit(0x42f6))return s;
      let af=pop();s.a=af>>>8;s.f=af&255;let v=sub(s.a,0x3a);s.a=v.a;s.f=v.f;
      if(s.a===0){write(0xf664,0);write(0xf665,0);}
      else{s.f=cp(s.a,0x4a);if(s.a===0x4a){s.a=1;write(0xf664,1);write(0xf665,1);}}
      v=sub(s.a,0x55);s.a=v.a;s.f=v.f;
      if(s.a!==0){s.pc=0x42c2;return s;}push((s.a<<8)|s.f);s.pc=0x430c;
    }
    if(s.pc===0x4316){push((s.a<<8)|s.f);s.a=read(s.hl);s.pc=0x4318;}
    if(s.pc===0x4318){s.hl=(s.hl+1)&65535;s.f=cp(s.a,1);
      if(s.a===1){s.a=read(s.hl);s.f=logical(s.a);s.a=1;}
      if(!(s.f&0x40)&&!emit(0x4324))return s;s.pc=0x430c;
    }
    if(s.pc===0x430c){
      s.a=read(s.hl);s.f=logical(s.a);const saved=word(s.sp);setWord(s.sp,s.hl);s.hl=saved;s.a=s.hl>>>8;s.hl=pop();
      if(s.f&0x40){s.pc=0x42c6;return s;}
      s.f=cp(s.a,read(s.hl));if(s.f&0x40){s.pc=0x42e9;return s;}
      s.pc=0x4316;
    }
  }
  throw new Error('BASIC literal scan exceeded maxSteps');
}
