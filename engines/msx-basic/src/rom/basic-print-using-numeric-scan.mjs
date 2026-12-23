// BASIC $612D–$6172: count PRINT USING integer and fractional format positions.
export function stepBasicPrintUsingNumericScan(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const add=b=>{const a=s.a,sum=a+b,v=sum&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|(((a&15)+(b&15)>15)?0x10:0)|((~(a^b)&(a^v)&0x80)?4:0)|(sum>255?1:0);};
  switch(s.pc){
    case 0x612d:s.hl=(s.hl+1)&65535;s.a=s.bc>>>8;cp(2);if(!(s.f&1)){s.a=read(s.hl);cp(0x24);}s.pc=0x6136;break;
    case 0x6136:s.a=0x20;if(!(s.f&0x40)){s.pc=0x6141;break;}s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);s.de=(s.de&0xff00)|inc(s.de&255);cp(0xaf);s.pc=0x613e;break;
    case 0x613d:s.a=0;s.f=0x44;s.pc=0x613e;break;
    case 0x613e:add(0x10);s.hl=(s.hl+1)&65535;s.pc=0x6141;break;
    case 0x6141:s.de=(s.de&0xff00)|inc(s.de&255);add(s.de>>>8);s.de=(s.a<<8)|(s.de&255);s.pc=0x6144;break;
    case 0x6144:s.de=(s.de&0xff00)|inc(s.de&255);s.bc&=0xff00;s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(s.f&0x40){s.pc=0x6192;break;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(0x2e);if(s.f&0x40){s.pc=0x6169;break;}cp(0x23);if(s.f&0x40){s.pc=0x6144;break;}cp(0x2c);if(!(s.f&0x40)){s.pc=0x6173;break;}s.a=(s.de>>>8)|0x40;{let p=s.a;p^=p>>>4;p^=p>>>2;p^=p>>>1;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(!(p&1)?4:0);}s.de=(s.a<<8)|(s.de&255);s.pc=0x6144;break;
    case 0x615e:s.a=read(s.hl);cp(0x23);s.a=0x2e;if(!(s.f&0x40)){s.pc=0x60f2;break;}s.bc=(s.bc&0xff00)|1;s.hl=(s.hl+1)&65535;s.pc=0x6169;break;
    case 0x6169:s.bc=(s.bc&0xff00)|inc(s.bc&255);s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(s.f&0x40){s.pc=0x6192;break;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;cp(0x23);s.pc=(s.f&0x40)?0x6169:0x6173;break;
    default:throw new RangeError('Unsupported PRINT USING numeric scan entry');
  }
  return s;
}
