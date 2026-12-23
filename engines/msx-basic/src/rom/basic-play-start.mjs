// BASIC $73E5–$752D: PLAY setup and musical string preparation.
export function stepBasicPlayStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x73e5:call(0xffc5,0x73e8);break;
    case 0x73e8:{push(s.hl);s.hl=0x752e;write(0xf956,s.hl);write(0xf957,s.hl>>>8);s.a=0;write(0xfb35,0);const old=0xfff6,sum=old+s.sp;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.sp&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);write(0xfb36,s.hl);write(0xfb37,s.hl>>>8);s.hl=pop();push((s.a<<8)|s.f);s.pc=0x73fd;break;}
    case 0x73fd:call(0x4c64,0x7400);break;
    case 0x7400:{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.hl);call(0x67d0,0x7405);break;}
    case 0x7405:call(0x2edf,0x7408);break;
    case 0x7408:s.a=s.de&255;s.f=logic(s.a);if(!s.a){s.de=0xe401;s.bc=0x7373;}s.pc=0x7413;break;
    case 0x7413:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);call(0x0150,0x7418);break;}
    case 0x7418:{write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=(s.hl+1)&65535;write(s.hl,s.bc);s.hl=(s.hl+1)&65535;s.de=s.hl;s.bc=0x1c;const sum=s.hl+s.bc;s.f=(s.f&0xc4)|((sum>>>8)&0x28)|(((s.hl&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.hl=sum&65535;[s.de,s.hl]=[s.hl,s.de];write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.bc=pop();s.hl=pop();s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);s.a=s.bc>>>8;cp(3);if(!(s.f&1))s.pc=0x7446;else{s.hl=(s.hl-1)&65535;call(0x10,0x7432);}break;}
    case 0x7432:if(s.f&0x40)s.pc=0x7439;else{push(s.bc);call(0x0008,0x7436);}break;
    case 0x7437:s.pc=0x73fd;break;
    case 0x7439:s.a=s.bc>>>8;write(0xfb38,s.a);call(0x7507,0x7440);break;
    case 0x7440:s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);s.a=s.bc>>>8;cp(3);s.pc=(s.f&1)?0x7439:0x7446;break;
    case 0x7446:s.hl=(s.hl-1)&65535;call(0x0010,0x7448);break;
    case 0x7448:if(!(s.f&0x40)){s.pc=0x4055;break;}push(s.hl);s.pc=0x744c;break;
    case 0x744c:s.a=0;s.f=0x44;s.pc=0x744d;break;
    case 0x744d:push((s.a<<8)|s.f);write(0xfb38,s.a);s.bc=(s.a<<8)|(s.bc&255);call(0x7521,0x7455);break;
    case 0x7455:if(s.f&1)s.pc=0x74d6;else{s.a=s.bc>>>8;call(0x0150,0x745c);}break;
    case 0x745c:s.a=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=0x74d6;break;}write(0xfb3b,s.a);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;write(0xfb3c,s.de);write(0xfb3d,s.de>>>8);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;push(s.hl);s.hl=(s.hl&0xff00)|0x24;call(0x0153,0x7477);break;
    case 0x7477:push(s.hl);s.hl=(read(0xfb36)|(read(0xfb37)<<8));s.hl=(s.hl-1)&65535;s.bc=pop();s.iff1=false;s.iff2=false;call(0x6253,0x7481);break;
    case 0x7481:s.de=pop();s.hl=s.bc;s.sp=s.hl;s.iff1=true;s.iff2=true;s.a=255;write(0xf958,s.a);s.pc=0x56a2;break;
    case 0x748e:s.a=read(0xfb3b);s.f=logic(s.a);s.pc=s.a?0x7497:0x7494;break;
    case 0x7494:call(0x7507,0x7497);break;
    case 0x7497:s.a=read(0xfb38);call(0x0150,0x749d);break;
    case 0x749d:{s.a=read(0xfb3b);write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.de=read(0xfb3c)|(read(0xfb3d)<<8);write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);s.hl=s.sp;s.de=s.hl;s.hl=read(0xfb36)|(read(0xfb37)<<8);s.iff1=false;s.iff2=false;s.sp=s.hl;s.bc=pop();s.bc=pop();s.bc=pop();push(s.hl);s.f=logic(s.a);const a=s.hl,b=s.de,d=a-b,v=d&65535;s.f=((v>>>8)&0xa8)|(v===0?0x40:0)|(((a^b^d)&0x1000)?0x10:0)|(((a^b)&(a^v)&0x8000)?4:0)|2|(d<0?1:0);s.hl=v;if(!v){s.pc=0x74d4;break;}s.a=0xf0&(s.hl&255);s.f=logic(s.a)|0x10;s.a|=s.hl>>>8;s.f=logic(s.a);if(s.a){s.pc=0x475a;break;}s.hl=(s.hl&0xff00)|0x24;call(0x0153,0x74c8);break;}
    case 0x74c8:s.bc=(pop()-1)&65535;call(0x6253,0x74cd);break;
    case 0x74cd:s.hl=pop();s.hl=(s.hl-1)&65535;write(s.hl,s.bc>>>8);s.hl=(s.hl-1)&65535;write(s.hl,s.bc);s.pc=0x74d6;break;
    case 0x74d4:s.bc=pop();s.bc=pop();s.pc=0x74d6;break;
    case 0x74d6:{s.iff1=true;s.iff2=true;const af=pop();s.a=af>>>8;s.f=af&255;s.a=inc(s.a);cp(3);if(s.f&1){s.pc=0x744d;break;}s.iff1=false;s.iff2=false;s.a=read(0xfc9b);cp(3);if(s.f&0x40){s.pc=0x7502;break;}s.a=read(0xfb35);const carry=s.a>>>7;s.a=((s.a<<1)|carry)&255;s.f=(s.f&0xc4)|(s.a&0x28)|carry;if(carry){s.pc=0x74f3;break;}s.hl=0xfb40;write(s.hl,inc(read(s.hl)));call(0x0099,0x74f3);break;}
    case 0x74f3:s.iff1=true;s.iff2=true;s.hl=0xfb35;s.a=read(s.hl)|0x80;s.f=logic(s.a);write(s.hl,s.a);cp(0x83);s.pc=(s.f&0x40)?0x7500:0x744c;break;
    case 0x7500:s.hl=pop();s.pc=pop();break;
    case 0x7502:call(0x0090,0x7505);break;
    case 0x7505:s.pc=0x7500;break;
    case 0x7507:s.a=inc(read(0xfb35));write(0xfb35,s.a);s.de=(s.de&0xff00)|255;s.pc=0x7510;break;
    case 0x7510:push(s.hl);push(s.bc);s.pc=0x7512;break;
    case 0x7512:push(s.de);s.a=read(0xfb38);s.iff1=false;s.iff2=false;call(0x00f9,0x751a);break;
    case 0x751a:s.iff1=true;s.iff2=true;s.de=pop();if(s.f&0x40){s.pc=0x7512;break;}s.bc=pop();s.hl=pop();s.pc=pop();break;
    case 0x7521:s.a=read(0xfb38);push(s.bc);s.iff1=false;s.iff2=false;call(0x00f6,0x7529);break;
    case 0x7529:s.iff1=true;s.iff2=true;s.bc=pop();cp(8);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC PLAY start entry');
  }
  return s;
}
