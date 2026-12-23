// BASIC $5DD8–$5DFE: parse absolute or relative DRAW M coordinates.
export function stepBasicGraphicsDrawCoordinate(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x5dd8:call(0x56e8,0x5ddb);break;
    case 0x5ddb:s.bc&=255;cp(0x2b);if(!(s.f&0x40)){cp(0x2d);if(!(s.f&0x40)){s.bc|=0x100;s.f&=1;}}s.a=s.bc>>>8;push((s.a<<8)|s.f);call(0x570b,0x5deb);break;
    case 0x5deb:call(0x5719,0x5dee);break;
    case 0x5dee:push(s.de);call(0x56e8,0x5df2);break;
    case 0x5df2:cp(0x2c);if(!(s.f&0x40)){s.pc=0x475a;break;}call(0x5719,0x5dfa);break;
    case 0x5dfa:{s.bc=pop();const af=pop();s.a=af>>>8;s.f=logic(s.a);s.pc=s.a?0x5e22:0x5dff;break;}
    default:throw new RangeError('Unsupported graphics DRAW coordinate entry');
  }
  return s;
}
