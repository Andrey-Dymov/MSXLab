// BASIC $71DB–$7229: cassette channel opening, flushing and closing stages.
export function stepBasicTapeChannelOpenClose(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x71db:push(s.hl);push(s.de);s.bc=6;add(s.bc);s.a=0;s.f=0x44;write(s.hl,0);write(0xfcb1,0);call(0x72cd,0x71e9);break;
    case 0x71e9:cp(4);if(s.f&0x40){s.pc=0x6e6b;break;}cp(1);if(s.f&0x40)s.pc=0x71fb;else{s.a=0xea;call(0x7125,0x71f7);}break;
    case 0x71f7:s.de=pop();s.hl=pop();s.pc=0x71be;break;
    case 0x71fb:s.bc=(s.bc&0xff00)|0xea;call(0x70b8,0x7200);break;
    case 0x7200:call(0x00e7,0x7203);break;
    case 0x7203:s.pc=0x71f7;break;
    case 0x7205:s.a=read(s.hl);cp(1);if(s.f&0x40)s.pc=0x7225;else{s.a=0x1a;push(s.hl);call(0x728b,0x7210);}break;
    case 0x7210:if(s.f&0x40)call(0x722f,0x7213);else s.pc=0x7213;break;
    case 0x7213:s.hl=pop();call(0x7281,0x7217);break;
    case 0x7217:if(s.f&0x40){s.pc=0x7225;break;}push(s.hl);add(s.bc);for(let i=0;i<256;i++){write(s.hl,0x1a);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|inc(s.bc&255);if(s.f&0x40)break;}s.hl=pop();call(0x722f,0x7225);break;
    case 0x7225:s.a=0;s.f=0x44;write(0xfcb1,0);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC tape channel entry');
  }
  return s;
}
