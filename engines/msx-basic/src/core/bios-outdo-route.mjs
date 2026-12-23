// PAL BIOS OUTDO routing: $0018/$1B45–$1B5B, $1BBB–$1BBE and
// ISFLIO $145F–$1469. Hooks and file/printer/display routines are boundaries.
export function routeBiosOutdo(memory, registers) {
  const s={...registers};
  const read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  for(let n=0;n<32;n++)switch(s.pc){
    case 0x0018:s.pc=0x1b45;break;
    case 0x1b45:push((s.a<<8)|s.f);s.pc=0x1b46;break;
    case 0x1b46:call(0xfee4,0x1b49);return s;
    case 0x1b49:call(0x145f,0x1b4c);break;
    case 0x145f:call(0xfedf,0x1462);return s;
    case 0x1462:push(s.hl);s.pc=0x1463;break;
    case 0x1463:s.hl=read(0xf864)|(read(0xf865)<<8);s.pc=0x1466;break;
    case 0x1466:s.a=s.hl&255;s.pc=0x1467;break;
    case 0x1467:s.a|=s.hl>>>8;s.f=logic(s.a);s.pc=0x1468;break;
    case 0x1468:s.hl=pop();s.pc=0x1469;break;
    case 0x1469:s.pc=pop();break;
    case 0x1b4c:s.pc=(s.f&0x40)?0x1b56:0x1b4e;break;
    case 0x1b56:s.a=read(0xf416);s.pc=0x1b59;break;
    case 0x1b59:s.f=logic(s.a);s.pc=0x1b5a;break;
    case 0x1b5a:s.pc=(s.f&0x40)?0x1bbb:0x1b5c;break;
    case 0x1bbb:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x1bbc;break;}
    case 0x1bbc:s.pc=0x08bc;return s;
    default:return s;
  }
  throw Error('OUTDO routing exceeded its instruction boundary');
}
