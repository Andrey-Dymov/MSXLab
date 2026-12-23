import { negateHl } from './negate-hl.mjs';
// BASIC $5871–$587A, $5883–$588D and $5898–$589A: line deltas.
export function stepBasicGraphicsDifference(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x5898){push(0x589b);s.pc=0x588e;return s;}
  if(s.pc===0x5871||s.pc===0x5883){const isX=s.pc===0x5871;s.hl=word(isX?0xfcb3:0xfcb5);const v=isX?s.bc:s.de;[s.a,s.f]=sub(s.hl&255,v&255);s.hl=(s.hl&0xff00)|s.a;[s.a,s.f]=sub(s.hl>>>8,v>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);s.pc=0x587a;}
  if(s.pc===0x587a){if(!(s.f&1)){s.pc=pop();return s;}s.pc=0x587b;}
  if(s.pc===0x587b){Object.assign(s,negateHl(s.hl));s.pc=pop();return s;}
  throw new RangeError('Unsupported graphics delta entry');
}
