// BASIC $722A–$7280: cassette channel input, output and end-of-file stages.
export function stepBasicTapeChannelIo(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const djnz=()=>{s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);return !!(s.bc>>>8);};
  switch(s.pc){
    case 0x722a:s.a=s.bc&255;call(0x728b,0x722e);break;
    case 0x722e:if(!(s.f&0x40))s.pc=pop();else s.pc=0x722f;break;
    case 0x722f:s.a=0;s.f=0x44;call(0x72f8,0x7233);break;
    case 0x7233:s.bc&=255;s.pc=0x7235;break;
    case 0x7235:s.a=read(s.hl);call(0x72de,0x7239);break;
    case 0x7239:s.hl=(s.hl+1)&65535;s.pc=djnz()?0x7235:0x00f0;break;
    case 0x723f:[s.de,s.hl]=[s.hl,s.de];s.hl=0xfcb1;call(0x72be,0x7246);break;
    case 0x7246:[s.de,s.hl]=[s.hl,s.de];call(0x729b,0x724a);break;
    case 0x724a:if(!(s.f&0x40))s.pc=0x7260;else{push(s.hl);call(0x72e9,0x7250);}break;
    case 0x7250:s.hl=pop();s.bc&=255;s.pc=0x7253;break;
    case 0x7253:call(0x72d4,0x7256);break;
    case 0x7256:write(s.hl,s.a);s.hl=(s.hl+1)&65535;if(djnz())s.pc=0x7253;else call(0x00e7,0x725d);break;
    case 0x725d:{const h=s.hl>>>8,n=(h-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((h&15)===0?0x10:0)|(h===0x80?4:0)|2;s.hl=(n<<8)|(s.hl&255);s.a=0;s.f=0x44;s.bc&=255;s.pc=0x7260;break;}
    case 0x7260:s.bc=(s.bc&0xff00)|s.a;add(s.bc);s.a=read(s.hl);[,s.f]=sub(s.a,0x1a,true);s.f=(s.f&0xc4)|0x10;if(!(s.f&0x40)){s.pc=pop();break;}write(0xfcb1,s.a);s.f=(s.f&0xc4)|1;s.pc=pop();break;
    case 0x726d:call(0x723f,0x7270);break;
    case 0x7270:s.hl=0xfcb1;write(s.hl,s.a);[s.a,s.f]=sub(s.a,0x1a);[s.a,s.f]=sub(s.a,1);s.a=(s.f&1)?255:0;s.f=(s.f&1)?0xbb:0x42;s.pc=0x2e9a;break;
    case 0x727c:s.hl=0xfcb1;write(s.hl,s.bc&255);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC tape channel I/O entry');
  }
  return s;
}
