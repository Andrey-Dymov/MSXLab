import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
// BASIC $437F–$4397, after H_ISRE returns. Handles function tokens; ordinary
// statement tokens continue at $43A2. Stops on buffer error or next token.
export function processBasicKeywordMatch(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  s.f=logical(s.a);if(s.a&0x80){s.pc=0x43a2;return s;}
  s.bc=pop();s.de=pop();s.a|=0x80;s.f=logical(s.a);push((s.a<<8)|s.f);s.a=0xff;
  push(0x438d);Object.assign(s,writeBasicTokenByte(memory,s));if(s.pc!==0x438d)return s;
  s.a=0;s.f=0x44;write(0xf665,0);const af=pop();s.a=af>>>8;s.f=af&255;
  push(0x4395);Object.assign(s,writeBasicTokenByte(memory,s));if(s.pc!==0x4395)return s;
  s.pc=0x42c2;return s;
}
