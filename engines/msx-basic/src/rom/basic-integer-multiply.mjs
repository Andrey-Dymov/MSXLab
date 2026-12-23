// BASIC $3193–$31E5 and $3215–$3220: signed integer multiply.
// Overflow promotion, integer negation and DAC storage are separate ROM paths.
export function stepBasicIntegerMultiply(memory, registers) {
  const s={...registers};
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const addhl=x=>{const before=s.hl,sum=before+x;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(x&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const deca=()=>{const before=s.a;s.a=(s.a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((before&15)===0?0x10:0)|(before===0x80?4:0)|2;};
  switch(s.pc){
    case 0x3193:s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);if(!s.a){s.pc=0x2f99;break;}push(s.hl);push(s.de);call(0x3215,0x319d);break;
    case 0x319d:push(s.bc);s.bc=s.hl;s.hl=0;s.a=16;s.pc=0x31a5;break;
    case 0x31a5: {
      for(let i=0;i<16;i++){
        addhl(s.hl);if(s.f&1){s.pc=0x31c7;return s;}
        [s.de,s.hl]=[s.hl,s.de];addhl(s.hl);[s.de,s.hl]=[s.hl,s.de];
        if(s.f&1){addhl(s.bc);if(s.f&1){s.pc=0x31c7;return s;}}
        deca();if(!s.a){s.bc=pop();s.de=pop();s.pc=0x31b5;return s;}
      }
      throw Error('Integer multiply exceeded 16 iterations');
    }
    case 0x31b5:s.a=s.hl>>>8;s.f=logic(s.a);if(s.f&0x80){s.pc=0x31bf;break;}s.de=pop();s.a=s.bc>>>8;s.pc=0x321d;break;
    case 0x31bf:s.a^=0x80;s.f=logic(s.a);s.a|=s.hl&255;s.f=logic(s.a);if(!s.a){s.pc=0x31d8;break;}[s.de,s.hl]=[s.hl,s.de];s.pc=0x31c9;break;
    case 0x31c7:s.bc=pop();s.hl=pop();s.pc=0x31c9;break;
    case 0x31c9:call(0x2fcb,0x31cc);break;
    case 0x31cc:s.hl=pop();call(0x2eb1,0x31d0);break;
    case 0x31d0:call(0x2fcb,0x31d3);break;
    case 0x31d3:s.bc=pop();s.de=pop();s.pc=0x325c;break;
    case 0x31d8:s.a=s.bc>>>8;s.f=logic(s.a);s.bc=pop();if(s.f&0x80){s.pc=0x2f99;break;}push(s.de);call(0x2fcb,0x31e2);break;
    case 0x31e2:s.de=pop();s.pc=0x2e8d;break;
    case 0x3215:s.a=(s.hl>>>8)^(s.de>>>8);s.f=logic(s.a);s.bc=(s.a<<8)|(s.bc&255);call(0x321c,0x321b);break;
    case 0x321b:[s.de,s.hl]=[s.hl,s.de];s.pc=0x321c;break;
    case 0x321c:s.a=s.hl>>>8;s.pc=0x321d;break;
    case 0x321d:s.f=logic(s.a);s.pc=(s.f&0x80)?0x3221:0x2f99;break;
    default:throw new RangeError('Unsupported integer multiply entry');
  }
  return s;
}
