// PAL MSX1 BIOS PLAY packet body $1166–$11AF. GETQ at $11E2 and PSG
// output at $1102 are explicit services; no IRQ cadence or waveform is modeled.
export function stepBiosPlayPacketBody(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=a=>{const v=(a+1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);return v;};
  const dec=a=>{const v=(a-1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;return v;};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const rlca=()=>{const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  switch(s.pc){
    case 0x1166:s.bc=(s.bc&0xff00)|dec(s.bc&255);if(s.f&0x40)s.pc=pop();else call(0x11e2,0x116b);break;
    case 0x116b:s.de=(s.a<<8)|(s.de&255);s.a&=0xc0;s.f=logic(s.a)|0x10;if(s.a)s.pc=0x1181;else call(0x11e2,0x1173);break;
    case 0x1173:s.de=(s.de&0xff00)|s.a;s.a=s.bc>>>8;rlca();call(0x1102,0x1179);break;
    case 0x1179:s.a=inc(s.a);s.de=(s.de&0xff00)|(s.de>>>8);call(0x1102,0x117e);break;
    case 0x117e:s.bc=(s.bc&0xff00)|dec(s.bc&255);s.pc=0x1166;break;
    case 0x1181:s.hl=(s.a<<8)|(s.hl&255);s.a&=0x80;s.f=logic(s.a)|0x10;if(!s.a)s.pc=0x1195;else{s.de=(s.de&0xff00)|(s.de>>>8);s.a=s.bc>>>8;[s.a,s.f]=add(s.a,8);call(0x1102,0x118d);}break;
    case 0x118d:s.a=s.de&255;s.a&=0x10;s.f=logic(s.a)|0x10;s.a=13;if(s.f&0x40)s.pc=0x1195;else call(0x1102,0x1195);break;
    case 0x1195:s.a=s.hl>>>8;s.a&=0x40;s.f=logic(s.a)|0x10;if(!s.a)s.pc=0x1166;else call(0x11e2,0x119d);break;
    case 0x119d:s.de=(s.a<<8)|(s.de&255);call(0x11e2,0x11a1);break;
    case 0x11a1:s.de=(s.de&0xff00)|s.a;s.a=11;call(0x1102,0x11a7);break;
    case 0x11a7:s.a=inc(s.a);s.de=(s.de&0xff00)|(s.de>>>8);call(0x1102,0x11ac);break;
    case 0x11ac:s.bc=(s.bc&0xff00)|dec(s.bc&255);s.bc=(s.bc&0xff00)|dec(s.bc&255);s.pc=0x1166;break;
    default:throw new RangeError('Unsupported BIOS packet body entry');
  }
  return s;
}
