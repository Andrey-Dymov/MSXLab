// BASIC $5F08–$5F5C: scan local and ordinary variable records.
// Found ($5FA4) and absent ($5F66) handling remain separate boundaries.
export function searchBasicVariables(memory, registers, {maxRecords=65536} = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const addhl=v=>{const x=s.hl,sum=x+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x5f08){s.a=0;s.f=0x44;write(0xf6a5,0);push(s.hl);s.a=read(0xf7b7);s.f=logic(s.a);write(0xf7b4,s.a);if(s.a===0)s.pc=0x5f52;else{s.hl=word(0xf6e6);s.de=0xf6e8;addhl(s.de);setword(0xf7b5,s.hl);[s.de,s.hl]=[s.hl,s.de];s.pc=0x5f3a;}}
  for(let n=0;n<maxRecords;n++){
    if(s.pc===0x5f52){s.hl=word(0xf6c4);setword(0xf7b5,s.hl);s.hl=word(0xf6c2);s.pc=0x5f3a;}
    if(s.pc===0x5f3a){[s.de,s.hl]=[s.hl,s.de];s.a=read(0xf7b5);s.f=cp(s.a,s.de&255);if(!(s.f&0x40)){s.pc=0x5f23;continue;}s.a=read(0xf7b6);s.f=cp(s.a,s.de>>>8);if(!(s.f&0x40)){s.pc=0x5f23;continue;}s.a=read(0xf7b4);s.f=logic(s.a);if(s.a===0){s.pc=0x5f66;return s;}s.a=0;s.f=0x44;write(0xf7b4,0);s.pc=0x5f52;continue;}
    if(s.pc===0x5f23){s.a=read(s.de);s.hl=(s.hl&0xff00)|s.a;s.de=(s.de+1)&65535;s.a=read(s.de);s.de=(s.de+1)&65535;s.f=cp(s.a,s.bc&255);if(s.f&0x40){s.a=read(0xf663);s.f=cp(s.a,s.hl&255);if(s.f&0x40){s.a=read(s.de);s.f=cp(s.a,s.bc>>>8);if(s.f&0x40){s.pc=0x5fa4;return s;}}}s.pc=0x5f36;}
    if(s.pc===0x5f36){s.de=(s.de+1)&65535;s.hl&=255;addhl(s.de);s.pc=0x5f3a;continue;}
    throw new RangeError('Unsupported variable-search entry');
  }
  throw new Error('BASIC variable search exceeded record limit');
}
