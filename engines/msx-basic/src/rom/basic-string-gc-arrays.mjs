// BASIC $66FA–$6741: traverse function parameter blocks and arrays during GC.
// Array-header decoding $2EDF and descriptor inspection $6742 are boundaries.
export function scanBasicGcArrays(memory, registers, {maxSteps=65536} = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const addhl=v=>{const x=s.hl,sum=x+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const compare=ret=>{push(ret);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==ret)throw new Error('DCOMPR changed return address');};
  for(let i=0;i<maxSteps;i++){
    if(s.pc===0x66fa){s.hl=word(0xf7b8);s.de=read(s.hl);s.hl=(s.hl+1)&65535;s.de|=read(s.hl)<<8;s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);s.hl=word(0xf6c4);if(s.a===0)s.pc=0x671a;else{[s.de,s.hl]=[s.hl,s.de];setword(0xf7b8,s.hl);s.hl=(s.hl+2)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;[s.de,s.hl]=[s.hl,s.de];addhl(s.de);setword(0xf7b5,s.hl);[s.de,s.hl]=[s.hl,s.de];s.pc=0x66e1;return s;}}
    if(s.pc===0x6719){s.bc=pop();s.pc=0x671a;}
    if(s.pc===0x671a){s.de=word(0xf6c6);compare(0x671f);if(s.f&0x40){s.pc=0x6763;return s;}s.a=read(s.hl);s.hl=(s.hl+1)&65535;push(0x6727);s.pc=0x2edf;return s;}
    if(s.pc===0x6727){push(s.hl);addhl(s.bc);s.f=cp(s.a,3);if(!(s.f&0x40)){s.pc=0x6719;continue;}setword(0xf69f,s.hl);s.hl=pop();s.bc=read(s.hl);addhl(s.bc);addhl(s.bc);s.hl=(s.hl+1)&65535;s.pc=0x6737;}
    if(s.pc===0x6737){[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf69f);[s.de,s.hl]=[s.hl,s.de];compare(0x673d);if(s.f&0x40){s.pc=0x671a;continue;}s.bc=0x6737;s.pc=0x6742;return s;}
    throw new RangeError('Unsupported GC array-scan entry');
  }
  throw new Error('BASIC GC array scan exceeded step limit');
}
