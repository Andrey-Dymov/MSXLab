import { getBasicCharacter } from './get-basic-character.mjs';
import { trimBasicLineEnd } from './trim-basic-line-end.mjs';
import { collectBasicLineNumber } from './collect-basic-line-number.mjs';
import { tokenizeBasicLiteralFlow } from './basic-tokenizer-literal-flow.mjs';
// BASIC $4173–$41B3. Line-number parsing and tokenizer literal stages are
// translated; remaining tokenization, BIOS and H_DIRD are separate operations.
export function stepBasicMainLoopLine(memory, registers, options = {}) {
  const { onCharacterHook } = options;
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4173){
    push(0x4174);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
    if(s.pc!==0x4174)throw new Error('CHRGTR changed return address');
    const old=(s.a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
    if(s.a===0){s.pc=0x4134;return s;}
    push((s.a<<8)|s.f);push(0x417c);s.pc=0x4769;Object.assign(s,collectBasicLineNumber(memory,s,{onCharacterHook}));
    if(s.pc!==0x417c)throw new Error('Line number parser changed return address');
  }
  if(s.pc===0x417c){if(s.f&1){push(0x4181);s.pc=0x014a;return s;}s.pc=0x4184;}
  if(s.pc===0x4181){if(s.f&0x40){s.pc=0x4055;return s;}s.pc=0x4184;}
  if(s.pc===0x4184){push(0x4187);Object.assign(s,trimBasicLineEnd(memory,s));if(s.pc!==0x4187)throw new Error('Line trim changed return address');}
  if(s.pc===0x4187){
    s.a=read(0xf6aa);s.f=logical(s.a);
    if(s.a!==0){s.f=cp(s.a,0x2a);if(s.a===0x2a){const c=read(s.hl);s.f=cp(s.a,c);if(s.a===c)s.hl=(s.hl+1)&65535;}}
    s.a=(s.de>>>8)|(s.de&255);s.f=logical(s.a);
    if(s.a!==0){s.a=read(s.hl);s.f=cp(s.a,0x20);if(s.a===0x20)s.hl=(s.hl+1)&65535;}
    push(s.de);push(0x41a3);s.pc=0x42b2;Object.assign(s,tokenizeBasicLiteralFlow(memory,s,options));
    if(s.pc!==0x41a3)return s;
  }
  if(s.pc===0x41a3){s.de=pop();const af=pop();s.a=af>>>8;s.f=af&255;setWord(0xf6af,s.hl);push(0x41ab);s.pc=0xff11;return s;}
  if(s.pc===0x41ab){if(s.f&1){s.pc=0x41b4;return s;}s.a=0;s.f=0x44;write(0xf6aa,0);s.pc=0x6d48;return s;}
  throw new RangeError('Unsupported BASIC line-processing entry');
}
