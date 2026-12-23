// BASIC SCREEN statement $79CC–$7A2C; parser, hooks and BIOS calls are boundaries.
const SCREEN_HOOK=0xffc0, LINE_LENGTH=0xf3b0, VDP_REGISTER_1_SHADOW=0xf3e0;
const KEY_CLICK_SWITCH=0xf3db, PRINTER_TIMING=0xf417;
export function stepBasicScreen(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const next=ret=>{s.hl=(s.hl-1)&65535;call(0x0010,ret);};
  const doneOr=target=>{s.pc=(s.f&0x40)?pop():target;};
  switch(s.pc){
    case 0x79cc:call(SCREEN_HOOK,0x79cf);break;
    case 0x79cf:cp(0x2c);if(s.f&0x40)s.pc=0x79ea;else call(0x521c,0x79d6);break;
    case 0x79d6:cp(4);if(!(s.f&1)){s.pc=0x475a;break;}push(s.hl);call(0x005f,0x79df);break;
    case 0x79df:s.a=read(LINE_LENGTH);s.de=(s.de&0xff00)|s.a;call(0x5201,0x79e6);break;
    case 0x79e6:s.hl=pop();next(0x79e9);break;
    case 0x79e9:doneOr(0x79ea);break;
    case 0x79ea:call(0x0008,0x79eb);break;
    case 0x79ec:cp(0x2c);if(s.f&0x40)s.pc=0x7a09;else call(0x521c,0x79f3);break;
    case 0x79f3:cp(4);if(!(s.f&1)){s.pc=0x475a;break;}s.a=read(VDP_REGISTER_1_SHADOW)&0xfc;s.f=logic(s.a)|0x10;s.a|=s.de&255;s.f=logic(s.a);write(VDP_REGISTER_1_SHADOW,s.a);push(s.hl);call(0x0069,0x7a05);break;
    case 0x7a05:s.hl=pop();next(0x7a08);break;
    case 0x7a08:doneOr(0x7a09);break;
    case 0x7a09:call(0x0008,0x7a0a);break;
    case 0x7a0b:cp(0x2c);if(s.f&0x40)s.pc=0x7a18;else call(0x521c,0x7a12);break;
    case 0x7a12:write(KEY_CLICK_SWITCH,s.a);next(0x7a17);break;
    case 0x7a17:doneOr(0x7a18);break;
    case 0x7a18:call(0x0008,0x7a19);break;
    case 0x7a1a:cp(0x2c);if(s.f&0x40)s.pc=0x7a24;else call(0x7a2d,0x7a21);break;
    case 0x7a21:next(0x7a23);break;
    case 0x7a23:doneOr(0x7a24);break;
    case 0x7a24:call(0x0008,0x7a25);break;
    case 0x7a26:call(0x521c,0x7a29);break;
    case 0x7a29:write(PRINTER_TIMING,s.a);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC SCREEN entry');
  }
  return s;
}
