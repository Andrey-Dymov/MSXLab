// BASIC PLAY parameter handlers, ROM $7586–$7683.
export function stepBasicPlayParameters(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  const add=b=>{const a=s.a,d=a+b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0);s.a=v;};
  const sub=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);s.a=v;};
  const setE=v=>{s.de=(s.de&0xff00)|(v&255);};
  switch(s.pc){
    case 0x7586:if(!(s.f&1))setE(8);s.pc=0x758a;break;
    case 0x758a:s.a=15;cp(s.de&255);s.pc=(s.f&1)?0x75df:0x758f;break;
    case 0x758f:s.a=s.de>>>8;s.f=logic(s.a);if(s.a)s.pc=0x75df;else{s.hl=(s.hl&0xff00)|0x12;call(0x0153,0x7598);}break;
    case 0x7598:s.a=0x40&read(s.hl);s.f=logic(s.a)|0x10;s.a|=s.de&255;s.f=logic(s.a);write(s.hl,s.a);s.pc=pop();break;
    case 0x759e:s.a=s.de&255;if(!(s.f&1)){s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.a=inc(s.a);setE(s.a);}s.pc=0x75a4;break;
    case 0x75a4:s.a|=s.de>>>8;s.f=logic(s.a);if(!s.a){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x13;call(0x0153,0x75ac);break;
    case 0x75ac:push(s.hl);s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;call(0x0020,0x75b2);break;
    case 0x75b2:s.hl=pop();if(!(s.f&0x40)){write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=(s.hl-2)&65535;s.a=0x40|read(s.hl);s.f=logic(s.a);write(s.hl,s.a);}s.pc=pop();break;
    case 0x75be:s.a=s.de&255;cp(16);if(!(s.f&1)){s.pc=0x75df;break;}s.a|=16;s.f=logic(s.a);setE(s.a);s.pc=0x758f;break;
    case 0x75c8:if(!(s.f&1))setE(4);s.pc=0x75cc;break;
    case 0x75cc:s.a=s.de&255;cp(65);if(!(s.f&1)){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x10;s.pc=0x75d3;break;
    case 0x75d3:call(0x0153,0x75d6);break;
    case 0x75d6:s.a=s.de>>>8;s.f=logic(s.a);if(s.a){s.pc=0x75df;break;}s.a|=s.de&255;s.f=logic(s.a);if(!s.a){s.pc=0x75df;break;}write(s.hl,s.a);s.pc=pop();break;
    case 0x75df:call(0x475a,0x75e2);break;
    case 0x75e2:if(!(s.f&1))setE(120);s.pc=0x75e6;break;
    case 0x75e6:s.a=s.de&255;cp(32);if(s.f&1){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x11;s.pc=0x75d3;break;
    case 0x75ef:if(!(s.f&1))setE(4);s.pc=0x75f3;break;
    case 0x75f3:s.a=s.de&255;cp(9);if(!(s.f&1)){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x0f;s.pc=0x75d3;break;
    case 0x75fc:if(!(s.f&1))setE(4);s.pc=0x7600;break;
    case 0x7600:s.a=s.de>>>8;s.f=logic(s.a);if(s.a){s.pc=0x75df;break;}s.a|=s.de&255;s.f=logic(s.a);if(!s.a){s.pc=0x75df;break;}cp(65);s.pc=(s.f&1)?0x760b:0x75df;break;
    case 0x760b:s.hl=0;push(s.hl);s.hl=0x10;call(0x0153,0x7614);break;
    case 0x7614:push(s.hl);s.hl=(s.hl+2)&65535;s.a=read(s.hl);write(0xfb39,s.a);write(s.hl,0x80);s.hl=(s.hl-2)&65535;s.pc=0x769c;break;
    case 0x7621:if(!(s.f&1)){s.pc=0x75df;break;}s.a=s.de>>>8;s.f=logic(s.a);if(s.a){s.pc=0x75df;break;}s.a|=s.de&255;s.f=logic(s.a);if(!s.a){s.pc=0x760b;break;}cp(97);if(!(s.f&1)){s.pc=0x75df;break;}s.a=s.de&255;s.bc&=255;setE(0);s.pc=0x7632;break;
    case 0x7632:do{sub(12);setE(inc(s.de&255));}while(!(s.f&1));add(12);add(s.a);s.bc=(s.bc&0xff00)|s.a;s.pc=0x7673;break;
    case 0x763e:s.bc=((s.bc&255)<<8)|(s.bc&255);s.a=s.bc&255;sub(0x40);add(s.a);s.bc=(s.bc&0xff00)|s.a;call(0x56ee,0x7647);break;
    case 0x7647:if(s.f&0x40){s.pc=0x7665;break;}cp(0x23);if(s.f&0x40){s.pc=0x7666;break;}cp(0x2b);if(s.f&0x40){s.pc=0x7666;break;}cp(0x2d);if(s.f&0x40){s.pc=0x765a;break;}call(0x570b,0x7658);break;
    case 0x7658:s.pc=0x7665;break;
    case 0x765a:s.bc=(s.bc&0xff00)|dec(s.bc&255);s.a=s.bc>>>8;cp(0x43);if(s.f&0x40){s.pc=0x7664;break;}cp(0x46);s.pc=(s.f&0x40)?0x7664:0x7665;break;
    case 0x7664:s.bc=(s.bc&0xff00)|dec(s.bc&255);s.pc=0x7665;break;
    case 0x7665:s.bc=(s.bc&0xff00)|dec(s.bc&255);s.pc=0x7666;break;
    case 0x7666:s.hl=(s.hl&0xff00)|15;call(0x0153,0x766b);break;
    case 0x766b:setE(read(s.hl));s.bc&=255;s.hl=0x755f;add16(s.bc);s.bc=(s.bc&0xff00)|read(s.hl);s.pc=0x7673;break;
    case 0x7673:s.hl=0x756e;add16(s.bc);s.a=s.de&255;setE(read(s.hl));s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.pc=0x767b;break;
    case 0x767b:for(;;){s.a=dec(s.a);if(!s.a)break;const d=s.de>>>8,dc=d&1,nd=d>>>1;s.f=logic(nd)|dc;const e=s.de&255,ec=e&1,ne=(e>>>1)|(dc<<7);s.f=logic(ne)|ec;s.de=(nd<<8)|ne;}s.pc=0x7687;break;
    default:throw new RangeError('Unsupported BASIC PLAY parameter entry');
  }
  return s;
}
