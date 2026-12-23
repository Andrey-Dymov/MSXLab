// BASIC $6C87–$6CE9: INPUT$ source selection and string input stages.
export function stepBasicInputString(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const exchange=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x6c87:call(0x0010,0x6c88);break;
    case 0x6c88:call(0x0008,0x6c89);break;
    case 0x6c8a:call(0x0008,0x6c8b);break;
    case 0x6c8c:push(s.hl);s.hl=read(0xf864)|(read(0xf865)<<8);push(s.hl);s.hl=0;write(0xf864,0);write(0xf865,0);s.hl=pop();exchange();call(0x521c,0x6c9c);break;
    case 0x6c9c:push(s.de);s.a=read(s.hl);cp(0x2c);if(s.f&0x40)call(0x0010,0x6ca3);else s.pc=0x6cb3;break;
    case 0x6ca3:call(0x6a9e,0x6ca6);break;
    case 0x6ca6:cp(1);if(s.f&0x40)s.pc=0x6cb0;else{cp(4);s.pc=(s.f&0x40)?0x6cb0:0x6e83;}break;
    case 0x6cb0:s.hl=pop();s.a=0;s.f=0x44;s.a=read(s.hl);s.pc=0x6cb3;break;
    case 0x6cb3:push((s.a<<8)|s.f);call(0x0008,0x6cb5);break;
    case 0x6cb6:{const af=pop();s.a=af>>>8;s.f=af&255;exchange();push((s.a<<8)|s.f);s.a=s.hl&255;s.f=logic(s.a);if(!s.a)s.pc=0x475a;else{push(s.hl);call(0x6627,0x6cc2);}break;}
    case 0x6cc2:[s.de,s.hl]=[s.hl,s.de];s.bc=pop();s.pc=0x6cc4;break;
    case 0x6cc4:{const af=pop();s.a=af>>>8;s.f=af&255;push(af);if(s.f&0x40)s.pc=0x6ce2;else call(0x009f,0x6ccb);break;}
    case 0x6ccb:push((s.a<<8)|s.f);call(0x00bd,0x6ccf);break;
    case 0x6ccf:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x6cd0;break;}
    case 0x6cd0:write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|dec(s.bc&255);if(!(s.f&0x40)){s.pc=0x6cc4;break;}{const af=pop();s.a=af>>>8;s.f=af&255;}s.bc=pop();s.hl=pop();call(0xfe8f,0x6cdb);break;
    case 0x6cdb:write(0xf864,s.hl);write(0xf865,s.hl>>>8);push(s.bc);s.pc=0x6654;break;
    case 0x6ce2:call(0x6c71,0x6ce5);break;
    case 0x6ce5:s.pc=(s.f&1)?0x6e83:0x6cd0;break;
    default:throw new RangeError('Unsupported BASIC INPUT$ entry');
  }
  return s;
}
