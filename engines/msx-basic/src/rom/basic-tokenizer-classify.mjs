// BASIC $42D9–$42E8: dispatch a byte according to quotes, spaces and DATA.
export function classifyBasicTokenCharacter(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['hl',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  s.f=cp(s.a,0x22);if(s.a===0x22){s.pc=0x4316;return s;}
  s.f=cp(s.a,0x20);if(s.a===0x20){s.pc=0x42e9;return s;}
  s.a=memory.read(0xf664);let bits=s.a,odd=0;while(bits){odd^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(odd?0:4);s.a=memory.read(s.hl);s.pc=(s.f&0x40)?0x4326:0x42e9;return s;
}
