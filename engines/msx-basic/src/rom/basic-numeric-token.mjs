import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
import { trimBasicLineEnd } from './trim-basic-line-end.mjs';
import { processBasicTokenizerLineNumber } from './basic-tokenizer-line-number.mjs';
// $4457–$44A1. The BASIC number parser $3299 remains an explicit boundary.
export function processBasicNumericToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const emit=ret=>{push(ret);Object.assign(s,writeBasicTokenByte(memory,s));return s.pc===ret;};
  if(s.pc===0x4457){push(s.de);push(s.bc);s.a=read(s.hl);push(0x445d);s.pc=0x3299;return s;}
  if(s.pc!==0x445d)throw new RangeError('Unsupported numeric token entry');
  push(0x4460);Object.assign(s,trimBasicLineEnd(memory,s));
  s.bc=pop();s.de=pop();push(s.hl);s.a=read(0xf663);s.f=cp(s.a,2);
  if(s.a===2){
    s.hl=read(0xf7f8)|(read(0xf7f9)<<8);s.a=s.hl>>>8;s.f=logical(s.a);const high=s.a;s.a=2;
    if(high===0){s.a=s.hl&255;s.hl=((s.hl&255)<<8)|15;s.f=cp(s.a,10);
      if(s.a>=10){s.pc=0x444b;return processBasicTokenizerLineNumber(memory,s);}
      [s.a,s.f]=add(s.a,0x11);s.pc=0x4450;return processBasicTokenizerLineNumber(memory,s);
    }
  }
  push((s.a<<8)|s.f);const old=s.a;s.a=((old>>>1)|((old&1)<<7));s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);[s.a,s.f]=add(s.a,0x1b);
  if(!emit(0x4486))return s;s.hl=0xf7f6;s.a=read(0xf663);s.f=cp(s.a,2);if(s.a===2)s.hl=0xf7f8;
  let af=pop();s.a=af>>>8;s.f=af&255;
  do {push((s.a<<8)|s.f);s.a=read(s.hl);if(!emit(0x4499))return s;af=pop();s.a=af>>>8;s.f=af&255;s.hl=(s.hl+1)&65535;
    const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
  }while(s.a!==0);
  s.hl=pop();s.pc=0x42c2;return s;
}
