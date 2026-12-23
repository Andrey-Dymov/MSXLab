// BASIC $5E42–$5E65 and $5E87–$5E99: DRAW options and graphics bounds.
export function stepBasicGraphicsDrawOptions(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5e42:s.a=0x40;s.pc=0x5e48;break;
    case 0x5e46:s.a=0x80;s.pc=0x5e48;break;
    case 0x5e48:s.hl=0xfcbb;s.a|=read(s.hl);s.f=logic(s.a);write(s.hl,s.a);s.pc=pop();break;
    case 0x5e4e:{if(!(s.f&1)){s.pc=0x5e59;break;}s.a=s.de&255;const a=s.a,b=4,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&1)){s.pc=0x5e59;break;}write(0xfcbd,s.a);s.pc=pop();break;}
    case 0x5e59:if(!(s.f&1)){s.pc=0x475a;break;}s.a=s.de>>>8;s.f=logic(s.a);if(s.a){s.pc=0x475a;break;}s.a=s.de&255;write(0xfcbc,s.a);s.pc=pop();break;
    case 0x5e87:if(!(s.f&1)){s.pc=0x5e59;break;}s.a=s.de&255;call(0x011a,0x5e8d);break;
    case 0x5e8d:s.pc=(s.f&1)?0x475a:pop();break;
    case 0x5e91:push(s.hl);call(0x010e,0x5e95);break;
    case 0x5e95:if(!(s.f&1)){s.pc=0x475a;break;}s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported graphics DRAW option entry');
  }
  return s;
}
