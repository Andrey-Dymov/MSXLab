import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
import { collectBasicLineNumber } from './collect-basic-line-number.mjs';
import { trimBasicLineEnd } from './trim-basic-line-end.mjs';
// BASIC $441D–$4456: select numeric handling and encode line-number tokens.
// Ordinary numeric conversion $4457 and nonnumeric characters $44A2 are separate.
export function processBasicTokenizerLineNumber(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const emit=ret=>{push(ret);Object.assign(s,writeBasicTokenByte(memory,s));return s.pc===ret;};
  if(s.pc===0x441d){
    s.a=read(s.hl);s.f=cp(s.a,0x2e);
    if(s.a!==0x2e){s.f=cp(s.a,0x3a);if(!(s.f&1)){s.pc=0x44a2;return s;}s.f=cp(s.a,0x30);if(s.f&1){s.pc=0x44a2;return s;}}
    s.pc=0x442c;
  }
  if(s.pc===0x442c){
    s.a=read(0xf665);s.f=logical(s.a);s.a=read(s.hl);s.bc=pop();s.de=pop();
    if(s.f&0x80){s.pc=0x42e9;return s;}if(s.f&0x40){s.pc=0x4457;return s;}
    s.f=cp(s.a,0x2e);s.pc=0x443a;
  }
  if(s.pc===0x443a){
    if(s.f&0x40){s.pc=0x42e9;return s;}
    s.a=14;if(!emit(0x4442))return s;push(s.de);
    push(0x4446);s.pc=0x4769;Object.assign(s,collectBasicLineNumber(memory,s,{onCharacterHook}));if(s.pc!==0x4446)throw new Error('Line number parser changed return address');
    push(0x4449);Object.assign(s,trimBasicLineEnd(memory,s));if(s.pc!==0x4449)throw new Error('Line trim changed return address');
  }
  if(s.pc===0x4449){const saved=word(s.sp);setWord(s.sp,s.hl);s.hl=saved;[s.de,s.hl]=[s.hl,s.de];s.pc=0x444b;}
  if(s.pc===0x444b){s.a=s.hl&255;if(!emit(0x444f))return s;s.a=s.hl>>>8;s.pc=0x4450;}
  if(s.pc===0x4450){s.hl=pop();if(!emit(0x4454))return s;s.pc=0x42c2;return s;}
  throw new RangeError('Unsupported numeric tokenizer entry');
}
