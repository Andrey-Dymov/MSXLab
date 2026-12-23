import { beginBiosScreenBlank } from './bios-screen-blank.mjs';
import { finishBiosScreenRegisterWrite } from './bios-screen-shadow.mjs';
import { beginBiosScreenColor, prepareBiosScreenColor } from './bios-screen-color-start.mjs';
import { beginBiosVdpRegisterWrite } from './bios-vdp-register-write.mjs';

// MSX1 PAL BIOS INIT32 $006F → $0538–$0563. Blanks the display, saves
// SCREEN 1 variables, and stops before $07F7. Caller provides mapped memory
// and VDP ports. EI is modeled atomically; interrupt delivery is external.
export function beginBiosInit32ToEi(memory, registers, vdp) {
  let s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x006f && s.pc !== 0x0538) throw new RangeError('Expected BIOS INIT32 entry');
  const read = p => memory.read(p & 0xffff), write = (p,v) => memory.write(p & 0xffff,v & 255);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp,value>>>8); s.sp = (s.sp - 1) & 0xffff; write(s.sp,value); };
  push(0x053b);s.pc=0x0577;return beginBiosScreenBlank(memory,s,vdp);
}

// This convenience path assumes no IRQ is accepted after EI. For real IRQs,
// use beginBiosInit32ToEi and hand control to an interrupt-aware scheduler.
export function beginBiosInit32(memory, registers, vdp) {
  let s = beginBiosInit32ToEi(memory, registers, vdp);
  s.iff1=true;s.iff2=true;s.pc=0x0589;s=finishBiosScreenRegisterWrite(memory,s);
  return resumeBiosInit32AfterBlank(memory,s);
}

// $053B–$0563: continue after the blanking routine has returned. This can
// follow a real IRQ once its handler has restored the interrupted state.
export function resumeBiosInit32AfterBlank(memory, registers) {
  let s={...registers};if(s.pc!==0x053b)throw new RangeError('Expected INIT32 after blanking');
  const read = p => memory.read(p & 0xffff), write = (p,v) => memory.write(p & 0xffff,v & 255);
  const word = p => read(p) | (read(p+1) << 8), setWord = (p,v) => { write(p,v);write(p+1,v>>>8); };
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp,value>>>8); s.sp = (s.sp - 1) & 0xffff; write(s.sp,value); };
  if(s.pc!==0x053b)throw new Error('Screen blanking return changed');
  s.a=1;write(0xfcaf,s.a);write(0xfcb0,s.a);s.a=read(0xf3af);write(0xf3b0,s.a);
  s.hl=word(0xf3bd);setWord(0xf922,s.hl);s.hl=word(0xf3c1);setWord(0xf924,s.hl);
  s.hl=word(0xf3c5);setWord(0xf926,s.hl);s.hl=word(0xf3c3);setWord(0xf928,s.hl);
  push(0x0564);s.pc=0x07f7;return s;
}

// $07F7–$0801 → $0832–$083A → $057F–$0587, for INIT32's SCREEN 1.
// Yield at EI, where the machine scheduler must handle the interrupt boundary.
export function continueBiosInit32ColorToEi(memory, registers, vdp) {
  if (registers.pc !== 0x07f7 || memory.read(0xfcaf) !== 1) throw new RangeError('Expected INIT32 SCREEN 1 color entry');
  let s = beginBiosScreenColor(memory, registers);
  s = prepareBiosScreenColor(memory, s);
  return beginBiosVdpRegisterWrite(s, vdp);
}
