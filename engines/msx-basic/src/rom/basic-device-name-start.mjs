// BASIC $6F15–$6F4C: locate a device prefix and prepare name-table matching.
export function stepBasicDeviceNameStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6f15:call(0xfeb2,0x6f18);break;
    case 0x6f18:s.a=read(s.hl);[,s.f]=sub(s.a,0x3a,true);if(s.f&1){s.pc=0x6f37;break;}push(s.hl);s.de=((s.de&255)<<8)|(s.de&255);s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|dec(s.de&255);s.pc=(s.f&0x40)?0x6f2e:0x6f24;break;
    case 0x6f24:for(let i=0;i<256;i++){[,s.f]=sub(s.a,0x3a,true);if(s.f&0x40){s.pc=0x6f3d;return s;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|dec(s.de&255);if(s.f&0x80){s.pc=0x6f2e;return s;}}throw Error('Device name scan exceeded 256 bytes');
    case 0x6f2e:s.de=(s.de&0xff00)|(s.de>>>8);s.hl=pop();s.a=0xff;s.f=0x44;call(0xfeb7,0x6f36);break;
    case 0x6f36:s.pc=pop();break;
    case 0x6f37:call(0xfebc,0x6f3a);break;
    case 0x6f3a:s.pc=0x6e6b;break;
    case 0x6f3d:s.a=s.de>>>8;[s.a,s.f]=sub(s.a,s.de&255);s.a=dec(s.a);s.bc=pop();push(s.de);push(s.bc);s.bc=(s.a<<8)|s.a;s.de=0x6f76;{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}push(s.hl);call(0x4ea9,0x6f4d);break;
    default:throw new RangeError('Unsupported BASIC device name entry');
  }
  return s;
}
