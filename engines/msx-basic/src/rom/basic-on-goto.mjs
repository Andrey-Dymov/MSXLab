// BASIC ON GOTO/GOSUB and event-list setup $490D–$495C.
// Value parsing, character scanning, line resolution and event installation are boundaries.
export function shouldDispatchOnBranch(index) { return (index & 255) === 1; }
export function stepBasicOnGoto(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), write = (p,v) => memory.write(p & 0xffff,v & 255);
  const push = v => { s.sp = (s.sp-1)&65535; write(s.sp,v>>>8); s.sp=(s.sp-1)&65535; write(s.sp,v); };
  const pop = () => { const v=read(s.sp)|(read(s.sp+1)<<8); s.sp=(s.sp+2)&65535; return v; };
  const call = (p,ret) => { push(ret); s.pc=p; };
  const logic = a => { let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return (a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0); };
  const cp = b => {const a=s.a,d=a-b,v=d&255;s.f=(v&128)|(b&40)|(v===0?64:0)|((a^b^d)&16)|(((a^b)&(a^v)&128)?4:0)|2|(d<0?1:0);};
  const dec = a => {const v=(a-1)&255;s.f=(s.f&1)|(v&168)|(v===0?64:0)|((a&15)===0?16:0)|(a===128?4:0)|2;return v;};
  const inc = a => {const v=(a+1)&255;s.f=(s.f&1)|(v&168)|(v===0?64:0)|((a&15)===15?16:0)|(a===127?4:0);return v;};
  const add = b => {const a=s.a,d=a+b,v=d&255;s.f=(v&0xa8)|(v===0?64:0)|(((a&15)+(b&15)>15)?16:0)|((~(a^b)&(a^v)&128)?4:0)|(d>255?1:0);s.a=v;};
  switch(s.pc){
    case 0x490d: call(0x7810,0x4910);break;
    case 0x4910: if(s.f&1){s.pc=0x4943;break;}push(s.bc);call(0x0010,0x4914);break;
    case 0x4913: call(0x0010,0x4914);break;
    case 0x4914: call(0x0008,0x4915);break;
    case 0x4916: s.a=0;s.f=0x44;s.pc=0x4917;break;
    case 0x4917: s.bc=pop();push(s.bc);cp(s.bc&255);if(!(s.f&1)){s.pc=0x4055;break;}push((s.a<<8)|s.f);call(0x4769,0x4921);break;
    case 0x4921: s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(!s.a)s.pc=0x492e;else call(0x4293,0x4928);break;
    case 0x4928: s.de=s.bc;s.hl=pop();s.pc=(s.f&1)?0x492e:0x481c;break;
    case 0x492e: {let af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();push(af);add(s.bc>>>8);push(s.bc);call(0x785c,0x4936);break;}
    case 0x4936: s.hl=(s.hl-1)&65535;call(0x0010,0x4938);break;
    case 0x4938: s.bc=pop();s.de=pop();if(s.f&64){s.pc=pop();break;}push(s.bc);push(s.de);call(0x0008,0x493e);break;
    case 0x493f: {const af=pop();s.a=inc(af>>>8);s.f=(s.f&~1)|(af&1);s.pc=0x4917;break;}
    case 0x4943: call(0x521c,0x4946);break;
    case 0x4946: s.a=read(s.hl);s.bc=(s.a<<8)|(s.bc&255);cp(0x8d);if(s.f&64)s.pc=0x494f;else call(0x0008,0x494d);break;
    case 0x494e: s.hl=(s.hl-1)&65535;s.pc=0x494f;break;
    case 0x494f: s.bc=(s.bc&0xff00)|(s.de&255);s.pc=0x4950;break;
    case 0x4950: {const c=s.bc&255;s.bc=(s.bc&0xff00)|dec(c);s.a=s.bc>>>8;if(shouldDispatchOnBranch(c))s.pc=0x4646;else call(0x476a,0x4958);break;}
    case 0x4958: cp(0x2c);s.pc=(s.f&64)?0x4950:pop();break;
    default: throw new RangeError('Unsupported BASIC ON GOTO/GOSUB entry');
  }
  return s;
}
