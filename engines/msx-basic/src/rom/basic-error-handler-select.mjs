// BASIC $40A4–$40D2. Stops before abort/output $40D3 or user handler $4620.
export function selectBasicErrorHandler(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['de',65535],['hl',65535],['bc',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  s.bc=word(s.sp);s.sp=(s.sp+2)&65535;
  s.a=s.de&255;s.bc=(s.bc&0xff00)|s.a;write(0xf414,s.a);
  s.hl=word(0xf6af);setWord(0xf6b7,s.hl);
  [s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf6b3);
  const previous=(s.hl>>>8)&(s.hl&255),result=(previous+1)&255;
  s.a=result;s.f=(result&0xa8)|(result===0?0x40:0)|((previous&15)===15?0x10:0)|(previous===0x7f?4:0);
  if(result!==0){setWord(0xf6be,s.hl);[s.de,s.hl]=[s.hl,s.de];setWord(0xf6c0,s.hl);}
  s.hl=word(0xf6b9);s.a=(s.hl>>>8)|(s.hl&255);s.f=logical(s.a);
  [s.de,s.hl]=[s.hl,s.de];s.hl=0xf6bb;
  if(s.a===0){s.pc=0x40d3;return s;}
  s.a&=read(s.hl);s.f=logical(s.a)|0x10;
  if(s.a!==0){s.pc=0x40d3;return s;}
  const old=read(s.hl),next=(old-1)&255;write(s.hl,next);
  s.f=(s.f&1)|(next&0xa8)|(next===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
  [s.de,s.hl]=[s.hl,s.de];s.pc=0x4620;return s;
}
