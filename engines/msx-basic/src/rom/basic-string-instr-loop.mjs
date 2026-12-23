// BASIC $6949–$696D: bytewise INSTR search and result calculation.
export function stepBasicStringInstrLoop(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  for(let i=0;i<200000;i++)switch(s.pc){
    case 0x6949:push(s.hl);push(s.de);push(s.bc);s.pc=0x694c;break;
    case 0x694c:s.a=read(s.de);[,s.f]=sub(s.a,read(s.hl),true);if(!(s.f&0x40)){s.pc=0x6966;break;}s.de=(s.de+1)&65535;s.bc=(s.bc&0xff00)|dec(s.bc&255);if(s.f&0x40){s.pc=0x695d;break;}s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);s.pc=(s.bc>>>8)?0x694c:0x6957;break;
    case 0x6957:s.de=pop();s.de=pop();s.bc=pop();s.pc=0x695a;break;
    case 0x695a:s.de=pop();s.a=0;s.f=0x44;s.pc=pop();return s;
    case 0x695d:{s.hl=pop();s.de=pop();s.de=pop();s.bc=pop();s.a=s.bc>>>8;[s.a,s.f]=sub(s.a,s.hl>>>8);const a=s.a,b=s.bc&255,d=a+b;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^s.a)&0x80)?4:0)|(d>255?1:0);s.a=inc(s.a);s.pc=pop();return s;}
    case 0x6966:s.bc=pop();s.de=pop();s.hl=pop();s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);s.pc=(s.bc>>>8)?0x6949:0x695a;break;
    default:throw new RangeError('Unsupported BASIC INSTR search loop entry');
  }
  throw Error('BASIC INSTR search exceeded limit');
}
