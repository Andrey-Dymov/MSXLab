// BASIC $6E92–$6F14: BSAVE/BLOAD address arguments and execution selection.
export function stepBasicBinaryLoadSave(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const store=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  switch(s.pc){
    case 0x6e92:call(0x6a0e,0x6e95);break;
    case 0x6e95:push(s.de);call(0x0008,0x6e97);break;
    case 0x6e98:call(0x6f0b,0x6e9b);break;
    case 0x6e9b:store(0xfcbf,s.de);push(s.de);call(0x0008,0x6ea2);break;
    case 0x6ea3:call(0x6f0b,0x6ea6);break;
    case 0x6ea6:store(0xf87d,s.de);s.hl=(s.hl-1)&65535;call(0x0010,0x6ead);break;
    case 0x6ead:if(s.f&0x40)s.pc=0x6eb9;else call(0x0008,0x6eb0);break;
    case 0x6eb1:call(0x6f0b,0x6eb4);break;
    case 0x6eb4:store(0xfcbf,s.de);s.pc=0x6eb9;break;
    case 0x6eb9:s.bc=pop();s.de=pop();push(s.hl);push(s.bc);s.a=s.de>>>8;cp(255);s.pc=(s.f&0x40)?0x6fd7:0x6e6b;break;
    case 0x6ec6:call(0x6a0e,0x6ec9);break;
    case 0x6ec9:push(s.de);s.a=0;s.f=0x44;write(0xfcbe,0);s.hl=(s.hl-1)&65535;call(0x0010,0x6ed0);break;
    case 0x6ed0:s.bc=0;if(s.f&0x40)s.pc=0x6ee8;else call(0x0008,0x6ed6);break;
    case 0x6ed7:cp(0x52);if(!(s.f&0x40))s.pc=0x6ee3;else{write(0xfcbe,s.a);call(0x0010,0x6edf);}break;
    case 0x6edf:if(s.f&0x40)s.pc=0x6ee8;else call(0x0008,0x6ee2);break;
    case 0x6ee3:call(0x6f0b,0x6ee6);break;
    case 0x6ee6:s.bc=s.de;s.pc=0x6ee8;break;
    case 0x6ee8:s.de=pop();push(s.hl);push(s.bc);s.a=s.de>>>8;cp(255);s.pc=(s.f&0x40)?0x7014:0x6e6b;break;
    case 0x6ef4:s.a=read(0xfcbe);s.f=logic(s.a);if(!s.a)s.pc=0x6f06;else{s.a=0;s.f=0x44;call(0x6b24,0x6efe);}break;
    case 0x6efe:s.hl=0x6cf3;push(s.hl);s.hl=read(0xfcbf)|(read(0xfcc0)<<8);s.pc=s.hl;break;
    case 0x6f06:s.hl=pop();s.a=0;s.f=0x44;s.pc=0x6b24;break;
    case 0x6f0b:call(0x4c64,0x6f0e);break;
    case 0x6f0e:push(s.hl);call(0x5439,0x6f12);break;
    case 0x6f12:s.de=pop();[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC binary load/save entry');
  }
  return s;
}
