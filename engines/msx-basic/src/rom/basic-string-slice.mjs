// BASIC $6861–$6899: LEFT$/RIGHT$ shared allocation and copy stages.
export function stepBasicStringSlice(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return [v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  switch(s.pc){
    case 0x6861:call(0x68e3,0x6864);break;
    case 0x6864:s.a=0;s.f=0x44;s.pc=0x6865;break;
    case 0x6865:{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;s.bc=(s.bc&0xff00)|s.a;s.a=0xe5;s.pc=0x6869;break;}
    case 0x6868:push(s.hl);s.pc=0x6869;break;
    case 0x6869:push(s.hl);s.a=read(s.hl);[,s.f]=sub(s.a,s.bc>>>8,true);if(s.f&1)s.bc&=0xff00;else {s.a=s.bc>>>8;s.de=14;}push(s.bc);call(0x668e,0x6876);break;
    case 0x6870:s.bc&=0xff00;push(s.bc);call(0x668e,0x6876);break;
    case 0x6876:{s.bc=pop();s.hl=pop();push(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|(s.bc>>>8);s.bc&=255;const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=s.hl;call(0x662a,0x6886);break;}
    case 0x6886:s.hl=(s.hl&0xff00)|s.a;call(0x67c7,0x688a);break;
    case 0x688a:s.de=pop();call(0x67d7,0x688e);break;
    case 0x688e:s.pc=0x6654;break;
    case 0x6891:call(0x68e3,0x6894);break;
    case 0x6894:s.de=pop();push(s.de);[s.a,s.f]=sub(read(s.de),s.bc>>>8);s.pc=0x6865;break;
    default:throw new RangeError('Unsupported BASIC string slice entry');
  }
  return s;
}
