import { getBiosPlayVoicePointer } from './bios-play-voice-pointer.mjs';
import { executeBiosPsgWrite } from './bios-psg-write.mjs';

// One MSX1 PAL BIOS INITIO queue/voice iteration $04E2–$0507. The caller
// handles the next $04D3 iteration or the external BIOS boundary $08DA.
// Interrupt delivery and device timing are not modeled.
export function executeInitioQueueFinish(memory, registers, ports) {
  let s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x04e2) throw new RangeError('Expected BIOS INITIO queue continuation $04E2');
  const read = address => memory.read(address & 0xffff), write = (address, value) => memory.write(address & 0xffff, value & 255);
  const word = address => read(address) | (read(address + 1) << 8);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const value = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return value; };
  const sub = (a, b) => {const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  [s.a,s.f]=sub(s.a,8);push((s.a<<8)|s.f);s.hl=(s.hl&0xff00)|15;push(0x04ea);s.pc=0x1477;
  s=getBiosPlayVoicePointer(memory,s);if(s.pc!==0x04ea)throw new Error('Voice pointer return changed');
  [s.de,s.hl]=[s.hl,s.de];s.hl=0x0508;s.bc=6;
  do{write(s.de,read(s.hl));s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=(s.bc-1)&65535;}while(s.bc);
  let af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();s.hl=pop();s.de=pop();
  s.hl=(s.hl+s.de)&65535;[s.de,s.hl]=[s.hl,s.de];s.a=(s.a+1)&255;
  {const d=s.a-3,v=d&255;s.f=(v&0x80)|(3&0x28)|(v===0?0x40:0)|((s.a^3^d)&0x10)|(((s.a^3)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);}
  if(s.f&1){s.pc=0x04d3;return s;}
  if(!ports||typeof ports.write!=='function')throw new TypeError('Expected a port bus with write');
  s.a=7;s.de=(s.de&0xff00)|0xb8;push(0x0505);s.pc=0x1102;s=executeBiosPsgWrite(memory,s,ports);
  if(s.pc!==0x0505)throw new Error('PSG write return changed');
  s.pc=0x08da;return s;
}
