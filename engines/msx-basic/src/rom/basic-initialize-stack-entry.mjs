// $62DB–$62EF: finalize NLONLY and prepare the saved interpreter stack.
export function prepareBasicInitializationStack(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x62db,0x62e5].includes(s.pc))throw new RangeError('Unsupported initialization stack entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x62db){s.a=read(0xf87c)&1;s.f=(s.a?0:0x40)|0x10|(s.a?0:4);if(s.a===0)write(0xf87c,0);}
  s.bc=pop();s.hl=word(0xf674);s.hl=(s.hl-2)&65535;setWord(0xf6b1,s.hl);s.hl=(s.hl+2)&65535;s.pc=0x62f0;return s;
}
