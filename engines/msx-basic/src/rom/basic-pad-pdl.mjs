// BASIC PDL $795A–$7965 and PAD $7969–$797F; device calls stay external.
// PAD selectors 1/2 and 5/6 return numeric coordinates; the others return booleans.
export function padResultMode(selector) {
  if (!Number.isInteger(selector) || selector < 0 || selector > 255) throw new RangeError('PAD selector must be a byte');
  const kind = selector & 3;
  return kind === 1 || kind === 2 ? 'number' : 'boolean';
}
export function stepBasicPadPdl(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x795a:call(0x521f,0x795d);break;
    case 0x795d:s.a=dec(s.a);cp(12);if(!(s.f&1)){s.pc=0x7951;break;}s.a=inc(s.a);call(0x00de,0x7966);break;
    case 0x7969:call(0x521f,0x796c);break;
    case 0x796c:cp(8);if(!(s.f&1)){s.pc=0x7951;break;}push((s.a<<8)|s.f);call(0x00db,0x7974);break;
    case 0x7974:{s.bc=(s.a<<8)|(s.bc&255);const af=pop();s.a=af>>>8;s.f=af&255;const selector=s.a;s.a&=3;s.f=logic(s.a)|0x10;s.a=dec(s.a);cp(2);s.a=s.bc>>>8;s.pc=padResultMode(selector)==='number'?0x7966:0x7957;break;}
    default:throw new RangeError('Unsupported BASIC PAD/PDL entry');
  }
  return s;
}
