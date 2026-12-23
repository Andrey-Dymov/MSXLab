import { getBasicCharacter } from './get-basic-character.mjs';
// BASIC $5EC5–$5F07: select a variable type from a suffix or DEFTBL,
// then choose scalar/array/erase lookup. Search itself remains a boundary.
export function selectBasicVariableType(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc!==0x5ec5)throw new RangeError('Unsupported variable-type entry');
  s.f=cp(s.a,0x26);let explicit=false;
  if(s.f&1){s.de=0x5eee;push(s.de);s.de=(2<<8)|(s.de&255);for(const [token,type] of [[0x25,2],[0x24,3],[0x21,4],[0x23,8]]){s.de=(type<<8)|(s.de&255);s.f=cp(s.a,token);if(s.a===token){s.pc=pop();explicit=true;break;}}if(!explicit){const af=pop();s.a=af>>>8;s.f=af&255;}}
  if(!explicit){s.a=s.bc&255;s.a&=0x7f;let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4)|0x10;s.de=s.a;push(s.hl);s.hl=0xf689;const sum=s.hl+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((0x689+(s.de&0xfff))>0xfff)?0x10:0)|(sum>65535?1:0);s.de=(read(s.hl)<<8)|(s.de&255);s.hl=pop();s.hl=(s.hl-1)&65535;}
  s.a=s.de>>>8;write(0xf663,s.a);push(0x5ef3);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==0x5ef3)throw new Error('CHRGTR changed return address');s.a=read(0xf6a5);const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;if(s.a===0){s.pc=0x5fe8;return s;}if(!(s.f&0x80)){s.pc=0x5f08;return s;}s.a=read(s.hl);[s.a,s.f]=sub(s.a,0x28);if(s.a===0){s.pc=0x5fba;return s;}[s.a,s.f]=sub(s.a,0x33);s.pc=s.a===0?0x5fba:0x5f08;return s;
}
