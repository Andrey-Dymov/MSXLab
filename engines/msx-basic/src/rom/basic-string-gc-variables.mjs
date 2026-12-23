// BASIC $66E1–$66F9: scan scalar variable records during string GC.
// A string descriptor is yielded to $6743; end of area continues at $66FA.
export function scanBasicGcVariables(memory, registers, {maxRecords=65536} = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  for(let i=0;i<maxRecords;i++){
    if(s.pc===0x66e1){s.de=word(0xf7b5);push(0x66e6);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x66e6)throw new Error('DCOMPR changed return address');if(s.f&0x40){s.pc=0x66fa;return s;}s.a=read(s.hl);s.hl=(s.hl+3)&65535;s.f=cp(s.a,3);if(s.a===3){push(0x66f3);s.pc=0x6743;return s;}s.pc=0x66f4;}
    if(s.pc===0x66f3){s.a=0;s.f=0x44;s.pc=0x66f4;}
    if(s.pc===0x66f4){s.de=s.a;const x=s.hl,sum=x+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.pc=0x66e1;continue;}
    throw new RangeError('Unsupported GC variable-scan entry');
  }
  throw new Error('BASIC GC variable scan exceeded record limit');
}
