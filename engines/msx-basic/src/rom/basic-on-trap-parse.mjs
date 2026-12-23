// BASIC $7810–$782F and $7838–$785B: ON trap source and INTERVAL parsing.
export function stepBasicOnTrapParse(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x7810:call(0xfdea,0x7813);break;
    case 0x7813:s.bc=10;cp(0xcc);if(s.f&0x40){s.pc=pop();break;}s.bc=0x0a01;cp(0x90);if(s.f&0x40){s.pc=pop();break;}s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);cp(0xc7);if(s.f&0x40){s.pc=pop();break;}cp(0xff);if(s.f&1){s.pc=pop();break;}push(s.hl);call(0x0010,0x7828);break;
    case 0x7828:cp(0xa3);if(s.f&0x40){s.pc=0x7833;break;}cp(0x85);s.pc=(s.f&0x40)?0x7838:0x7830;break;
    case 0x7838:call(0x0010,0x7839);break;
    case 0x7839:cp(0x45);if(!(s.f&0x40)){s.pc=0x7830;break;}s.bc=pop();call(0x0010,0x783f);break;
    case 0x783f:call(0x0008,0x7840);break;
    case 0x7841:call(0x0008,0x7842);break;
    case 0x7843:call(0x0008,0x7844);break;
    case 0x7845:call(0x0008,0x7846);break;
    case 0x7847:call(0x542f,0x784a);break;
    case 0x784a:s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(!s.a){s.pc=0x475a;break;}[s.de,s.hl]=[s.hl,s.de];write(0xfca0,s.hl);write(0xfca1,s.hl>>>8);write(0xfca2,s.hl);write(0xfca3,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.bc=0x1101;s.hl=(s.hl-1)&65535;s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC ON trap parser entry');
  }
  return s;
}
