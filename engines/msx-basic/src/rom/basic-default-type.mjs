// BASIC $4718–$475E: DEFSTR/DEFINT/DEFSNG/DEFDBL and checked word operand.
// Calls into character scanning, letter validation and expression evaluation remain boundaries.
export function stepBasicDefaultType(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), write = (p, v) => memory.write(p & 0xffff, v & 255);
  const push = v => { s.sp = (s.sp - 1) & 65535; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 65535; write(s.sp, v); };
  const pop = () => { const v = read(s.sp) | read(s.sp + 1) << 8; s.sp = (s.sp + 2) & 65535; return v; };
  const call = (p, ret) => { push(ret); s.pc = p; };
  const sub = (a,b,cp=false) => { const d=a-b,v=d&255; s.f=(v&128)|(cp?(b&40):(v&40))|(v===0?64:0)|((a^b^d)&16)|(((a^b)&(a^v)&128)?4:0)|2|(d<0?1:0); return v; };
  const inc = a => { const v=(a+1)&255; s.f=(s.f&1)|(v&168)|(v===0?64:0)|((a&15)===15?16:0)|(a===127?4:0); return v; };
  const dec = a => { const v=(a-1)&255; s.f=(s.f&1)|(v&168)|(v===0?64:0)|((a&15)===0?16:0)|(a===128?4:0)|2; return v; };
  const rst = ret => call(0x10,ret);
  switch(s.pc) {
    case 0x4718: case 0x471b: case 0x471e: case 0x4721: {
      const types = {0x4718:3,0x471b:2,0x471e:4,0x4721:8}; s.de=(s.de&0xff00)|types[s.pc];
      // Each skipped LD E, n is consumed as the operand of LD BC, nn.
      if(s.pc!==0x4721) s.bc=0x081e;
      call(0x64a7,0x4726); break;
    }
    case 0x4723: call(0x64a7,0x4726); break;
    case 0x4726:
      s.bc=0x4055; push(s.bc); if(s.f&1){s.pc=pop();break;}
      s.a=sub(s.a,65);s.bc=(s.a<<8)|s.a;rst(0x4730);break;
    case 0x4730: sub(s.a,0xf2,true); if(s.f&64)rst(0x4735);else s.pc=0x473d;break;
    case 0x4735: call(0x64a7,0x4738);break;
    case 0x4738:
      if(s.f&1){s.pc=pop();break;}s.a=sub(s.a,65);s.bc=(s.a<<8)|(s.bc&255);rst(0x473d);break;
    case 0x473d: {
      s.a=(s.bc>>>8)&255;s.a=sub(s.a,s.bc&255);if(s.f&1){s.pc=pop();break;}s.a=inc(s.a);
      const old=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=old;
      s.hl=0xf6ca;s.bc&=255;const sum=s.hl+s.bc;
      s.f=(s.f&0xc4)|((sum>>>8)&40)|(((s.hl&0xfff)+(s.bc&0xfff)>0xfff)?16:0)|(sum>65535?1:0);s.hl=sum&65535;
      do {write(s.hl,s.de);s.hl=(s.hl+1)&65535;s.a=dec(s.a);}while(s.a!==0);
      s.hl=pop();s.a=read(s.hl);sub(s.a,44,true);if(!(s.f&64))s.pc=pop();else rst(0x4753);break;
    }
    case 0x4753:call(0x64a7,0x4726);break;
    case 0x4755:rst(0x4756);break;
    case 0x4756:call(0x520f,0x4759);break;
    case 0x4759:if(!(s.f&128)){s.pc=pop();break;} // fall through
    case 0x475a:s.de=(s.de&0xff00)|5;s.pc=0x406f;break;
    default:throw new RangeError('Unsupported BASIC default type entry');
  }
  return s;
}
