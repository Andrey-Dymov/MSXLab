// BASIC $60DC–$612C: scan string and number markers in PRINT USING formats.
export function stepBasicPrintUsingScan(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const incC=()=>{const c=s.bc&255,v=(c+1)&255;s.bc=(s.bc&0xff00)|v;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((c&15)===15?0x10:0)|(c===0x7f?4:0);};
  const decB=()=>{const b=s.bc>>>8,v=(b-1)&255;s.bc=(v<<8)|(s.bc&255);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((b&15)===0?0x10:0)|(b===0x80?4:0)|2;};
  switch(s.pc){
    case 0x60dc:s.de=(s.de&0xff00)|(s.bc>>>8);push(s.hl);s.bc=(s.bc&0xff00)|2;s.pc=0x60e0;break;
    case 0x60e0:for(let i=0;i<256;i++){s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(0x5c);if(s.f&0x40){s.pc=0x6210;return s;}cp(0x20);if(!(s.f&0x40)){s.pc=0x60ee;return s;}incC();s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x60ee;return s;}}throw Error('PRINT USING marker scan overflow');
    case 0x60ee:s.hl=pop();s.bc=((s.de&255)<<8)|(s.bc&255);s.a=0x5c;s.pc=0x60f2;break;
    case 0x60f2:call(0x6246,0x60f5);break;
    case 0x60f5:call(0x0018,0x60f6);break;
    case 0x60f6:s.a=0;s.f=0x44;s.de=0;s.pc=0x60f9;break;
    case 0x60f9:call(0x6246,0x60fc);break;
    case 0x60fc:s.de=(s.a<<8)|(s.de&255);s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(0x21);if(s.f&0x40){s.pc=0x620d;break;}cp(0x23);if(s.f&0x40){s.pc=0x6144;break;}cp(0x26);if(s.f&0x40){s.pc=0x6209;break;}decB();if(s.f&0x40){s.pc=0x61f5;break;}cp(0x2b);s.a=8;if(s.f&0x40){s.pc=0x60f9;break;}s.hl=(s.hl-1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(0x2e);if(s.f&0x40){s.pc=0x615e;break;}cp(0x5c);if(s.f&0x40){s.pc=0x60dc;break;}cp(read(s.hl));if(!(s.f&0x40)){s.pc=0x60f2;break;}cp(0x24);if(s.f&0x40){s.pc=0x613d;break;}cp(0x2a);s.pc=(s.f&0x40)?0x612d:0x60f2;break;
    default:throw new RangeError('Unsupported PRINT USING scan entry');
  }
  return s;
}
