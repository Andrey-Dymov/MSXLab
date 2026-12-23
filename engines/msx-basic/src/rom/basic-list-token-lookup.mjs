// BASIC $5336–$5360: find a token in the ROM keyword table and emit its text.
export function lookupBasicListToken(memory, registers, {maxSteps=65536}={}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x5336)throw new RangeError('Unsupported LIST token lookup entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const incC=()=>{const old=s.bc&255,v=(old+1)&255;s.bc=(s.bc&0xff00)|v;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);};
  let steps=0;incC();
  for(;;){if(++steps>maxSteps)throw new Error('LIST token lookup exceeded limit');s.hl=(s.hl+1)&65535;s.de=s.hl;
    for(;;){if(++steps>maxSteps)throw new Error('LIST token lookup exceeded limit');s.a=read(s.hl);s.f=logic(s.a);if(!s.a){incC();break;}s.hl=(s.hl+1)&65535;if(!(s.f&0x80))continue;s.a=read(s.hl);cp(s.bc>>>8);if(!(s.f&0x40))break;
      [s.de,s.hl]=[s.hl,s.de];s.a=s.bc&255;s.de=pop();s.bc=pop();cp(0x5b);if(s.f&0x40){s.a=read(s.hl);s.hl=(s.hl+1)&65535;}
      for(;;){if(++steps>maxSteps)throw new Error('LIST token output exceeded limit');s.de=(s.de&0xff00)|s.a;s.a&=0x7f;s.f=logic(s.a)|0x10;write(s.bc,s.a);s.bc=(s.bc+1)&65535;const old=s.de>>>8,v=(old-1)&255;s.de=(v<<8)|(s.de&255);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;if(!v){s.pc=0x66a7;return s;}s.a|=s.de&255;s.f=logic(s.a);if(s.f&0x80){s.hl=pop();s.pc=0x5293;return s;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;}
    }
  }
}
