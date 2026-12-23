// BASIC $56E8–$5718: read or rewind a PLAY/music command character.
export function stepBasicMusicCharacter(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x56e8){push(0x56eb);s.pc=0x56ee;return s;}
  if(s.pc===0x56eb){s.pc=(s.f&0x40)?0x56ae:pop();return s;}
  if(s.pc===0x56ee){push(s.hl);s.pc=0x56ef;}
  if(s.pc===0x56ef){for(let n=0;n<256;n++){s.hl=0xfb3b;s.a=read(s.hl);s.f=logical(s.a);if(!s.a){s.pc=0x5709;break;}const old=s.a,v=(old-1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;s.hl=word(0xfb3c);s.a=read(s.hl);s.hl=(s.hl+1)&65535;setword(0xfb3c,s.hl);cp(0x20);if(s.f&0x40)continue;cp(0x60);if(!(s.f&1)){const a=s.a,d=a-0x20,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^0x20^d)&0x10)|(((a^0x20)&(a^v)&0x80)?4:0)|2|(d<0?1:0);}s.pc=0x5709;break;}if(s.pc===0x56ef)throw new Error('Music character scan exceeded length');}
  if(s.pc===0x5709){s.hl=pop();s.pc=pop();return s;}
  if(s.pc===0x570b){push(s.hl);s.hl=0xfb3b;const old=read(s.hl),v=(old+1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.hl=(word(0xfb3c)-1)&65535;setword(0xfb3c,s.hl);s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported music character entry');
}
