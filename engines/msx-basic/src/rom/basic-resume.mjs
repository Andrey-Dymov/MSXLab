// BASIC RESUME $495D–$49A9. Parsing, GOTO, CHRGTR and statement skip are boundaries.
const ONEFLG=0xf6bb, ONELIN=0xf6b9, ERRFLG=0xf414, ERRTXT=0xf6b7, ERRLIN=0xf6b3, CURLIN=0xf41c;
export function resumeSavedPosition({ textAddress, lineNumber, nextStatement }) {
  return { textAddress, lineNumber, nextStatement: Boolean(nextStatement) };
}
export function stepBasicResume(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8), store=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=()=>{const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);};
  switch(s.pc){
    case 0x495d:s.a=read(ONEFLG);s.f=logic(s.a);if(s.a){s.pc=0x496c;break;}store(ONELIN,s.a);s.pc=0x4064;break;
    case 0x496c:inc();write(ERRFLG,s.a);s.a=read(s.hl);cp(0x83);if(s.f&0x40){s.pc=0x4985;break;}call(0x4769,0x4978);break;
    case 0x4978:if(!(s.f&0x40)){s.pc=pop();break;}s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(!s.a){s.pc=0x4989;break;}call(0x47eb,0x4980);break;
    case 0x4980:s.a=0;s.f=0x44;write(ONEFLG,0);s.pc=pop();break;
    case 0x4985:call(0x0010,0x4986);break;
    case 0x4986:if(!(s.f&0x40))s.pc=pop();else s.pc=0x498e;break;
    case 0x4989:s.a=0;s.f=0x44;write(ONEFLG,0);inc();s.pc=0x498e;break;
    case 0x498e:{const position=resumeSavedPosition({textAddress:word(ERRTXT),lineNumber:word(ERRLIN),nextStatement:!(s.f&0x40)});s.de=position.lineNumber;store(CURLIN,position.lineNumber);s.hl=position.textAddress;if(position.nextStatement){s.pc=pop();break;}s.a=read(s.hl);s.f=logic(s.a);if(!s.a)s.hl=(s.hl+4)&65535;s.pc=0x49a2;break;}
    case 0x49a2:s.hl=(s.hl+1)&65535;s.a=0;s.f=0x44;write(ONEFLG,0);s.pc=0x485b;break;
    default:throw new RangeError('Unsupported BASIC RESUME entry');
  }
  return s;
}
