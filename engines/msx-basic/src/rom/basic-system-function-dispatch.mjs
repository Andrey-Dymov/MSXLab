// BASIC $4E15–$4E40 and $4E64–$4E86: dispatch special function tokens.
export function dispatchBasicSystemFunction(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const first=[[0xed,0x5803],[0xcb,0x7900],[0xc7,0x7a84],[0xc8,0x7b47],[0xc9,0x7bcb],[0xc1,0x791b],[0xea,0x7c3e],[0xe9,0x7c43],[0xe7,0x4e41]];
  const second=[[0xdd,0x4fd5],[0xe5,0x68eb],[0xec,0x7347],[0xe3,0x6829],[0x85,0x6c87],[0xe8,0x790a],[0xde,0x5040]];
  if(s.pc!==0x4e15&&s.pc!==0x4e64)throw new RangeError('Unsupported system-function entry');
  for(const [token,target] of s.pc===0x4e15?first:second){s.f=cp(s.a,token);if(s.a===token){s.pc=target;return s;}}
  s.pc=s.pc===0x4e15?0x4e64:0x4e87;return s;
}
