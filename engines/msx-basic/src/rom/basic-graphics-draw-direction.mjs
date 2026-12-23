// BASIC $5D6E–$5D82 and $5DB1–$5DD7: start DRAW and select direction vectors.
export function stepBasicGraphicsDrawDirection(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x5d6e:{s.a=read(0xfcaf);const a=s.a,b=2,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(d<0){s.pc=0x475a;break;}s.de=0x5d83;s.a=0;s.f=0x44;write(0xfcbb,0);write(0xf958,0);s.pc=0x566c;break;}
    case 0x5db1:call(0x5b0b,0x5db4);break;
    case 0x5db4:s.bc=0;s.pc=0x5dff;break;
    case 0x5db9:call(0x5b0b,0x5dbc);break;
    case 0x5dbc:s.bc=s.de;s.de=0;s.pc=0x5dff;break;
    case 0x5dc3:call(0x5b0b,0x5dc6);break;
    case 0x5dc6:s.bc=s.de;s.pc=0x5dff;break;
    case 0x5dca:s.bc=s.de;s.pc=0x5dcc;
    case 0x5dcc:call(0x5b0b,0x5dcf);break;
    case 0x5dcf:s.pc=0x5dff;break;
    case 0x5dd1:call(0x5b0b,0x5dd4);break;
    case 0x5dd4:s.bc=s.de;s.pc=0x5dcc;break;
    default:throw new RangeError('Unsupported graphics DRAW direction entry');
  }
  return s;
}
