// BASIC $710D–$715C: cassette search messages and save headers/data.
export function stepBasicTapeHeader(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const djnz=()=>{s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);return !!(s.bc>>>8);};
  switch(s.pc){
    case 0x710d:s.de=((read(0xf41c)|(read(0xf41d)<<8))+1)&65535;s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(s.a)s.pc=pop();else call(0x6678,0x7118);break;
    case 0x7118:s.hl=0xf871;s.bc=0x0600|(s.bc&255);s.pc=0x711d;break;
    case 0x711d:s.a=read(s.hl);s.hl=(s.hl+1)&65535;call(0x0018,0x7120);break;
    case 0x7120:s.pc=djnz()?0x711d:0x7328;break;
    case 0x7125:call(0x72f8,0x7128);break;
    case 0x7128:s.bc=0x0a00|(s.bc&255);s.pc=0x712a;break;
    case 0x712a:call(0x72de,0x712d);break;
    case 0x712d:if(djnz())s.pc=0x712a;else{s.bc=0x0600|(s.bc&255);s.hl=0xf866;s.pc=0x7134;}break;
    case 0x7134:s.a=read(s.hl);s.hl=(s.hl+1)&65535;call(0x72de,0x7139);break;
    case 0x7139:s.pc=djnz()?0x7134:0x00f0;break;
    case 0x713e:push(s.hl);call(0x54ea,0x7142);break;
    case 0x7142:s.a=0;s.f=0x44;call(0x72f8,0x7146);break;
    case 0x7146:s.de=pop();s.hl=read(0xf87d)|(read(0xf87e)<<8);s.pc=0x714a;break;
    case 0x714a:s.a=read(s.de);s.de=(s.de+1)&65535;call(0x72de,0x714f);break;
    case 0x714f:call(0x0020,0x7150);break;
    case 0x7150:if(!(s.f&0x40))s.pc=0x714a;else{s.hl=(s.hl&0xff00)|7;s.pc=0x7154;}break;
    case 0x7154:call(0x72de,0x7157);break;
    case 0x7157:s.hl=(s.hl&0xff00)|dec(s.hl&255);s.pc=(s.f&0x40)?0x00f0:0x7154;break;
    default:throw new RangeError('Unsupported BASIC tape header entry');
  }
  return s;
}
