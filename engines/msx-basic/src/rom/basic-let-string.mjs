// BASIC $48B0–$48DD: decide whether LET must copy a string descriptor.
// Descriptor reclamation $67EE and allocation/copy $6611 are boundaries.
export function stepBasicLetString(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const compare=ret=>{push(ret);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==ret)throw new Error('DCOMPR changed return address');};
  if(s.pc===0x48b0){s.hl=word(0xf7f8);push(s.hl);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=0xf41e;compare(0x48bc);if(s.f&1)s.pc=0x48d2;else{s.hl=word(0xf6c6);compare(0x48c2);s.de=pop();if(!(s.f&1))s.pc=0x48da;else{s.hl=0xf697;compare(0x48c9);if(s.f&1)s.pc=0x48d1;else{s.hl=0xf679;compare(0x48cf);s.pc=(s.f&1)?0x48da:0x48d1;}}}}
  if(s.pc===0x48d1){s.a=0xd1;s.pc=0x48d3;}
  if(s.pc===0x48d2){s.de=pop();s.pc=0x48d3;}
  if(s.pc===0x48d3){push(0x48d6);s.pc=0x67ee;return s;}
  if(s.pc===0x48d6){[s.de,s.hl]=[s.hl,s.de];push(0x48da);s.pc=0x6611;return s;}
  if(s.pc===0x48da){push(0x48dd);s.pc=0x67ee;return s;}
  if(s.pc===0x48dd){const w=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;s.pc=0x48de;return s;}
  throw new RangeError('Unsupported LET string entry');
}
