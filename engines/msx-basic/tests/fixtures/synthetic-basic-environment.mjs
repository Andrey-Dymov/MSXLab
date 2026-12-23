// Narrow test fixture for numbered PRINT/END programs, not a BASIC boot.
import { executeBiosVram } from '../../src/core/bios-vram.mjs';
import { getValueType } from '../../src/rom/value-type.mjs';
import { Memory } from '../../src/core/memory.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
import { executeBiosPsgWrite } from '../../src/core/bios-psg-write.mjs';
import { loadBasicSourceLine, runBasicSource } from '../../src/rom/basic-program-runtime.mjs';

export function createSyntheticBasicEnvironment(rom, { flags = 0, initializeDefaultTypes = false, installErrorHook = false, continueUnhandledErrors = false, psg, vdp, onVramBios, onVdpRegisterBios, stubScreen = false, onScreen } = {}) {
  const memory = new Memory();
  memory.buffer(0, 0x8000).set(rom);
  memory.buffer(0xc000, 0x4000).fill(0);
  memory.write(0xffff, 0xff); // WebMSX slot register, not ordinary RAM.
  const word = (p, v) => { memory.write(p, v & 255); memory.write(p + 1, v >>> 8); };
  for (const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52]) memory.write(hook,0xc9);
  memory.write(0xf3b0,40);memory.write(0xf678,0x7a);memory.write(0xf679,0xf6);memory.write(0xf69b,0);memory.write(0xf69c,0xe0);memory.write(0xf6aa,0);memory.write(0xf6a9,0);word(0xf6af,0xa5a5);memory.write(0xf415,0);memory.write(0xf87c,1);memory.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
  if (initializeDefaultTypes) for (let i=0;i<26;i++) memory.write(0xf6ca+i,8);
  if (installErrorHook) memory.write(0xffb1,0xc9);
  if (continueUnhandledErrors) for(const hook of [0xfefd,0xff02,0xff07]) memory.write(hook,0xc9);
  if (stubScreen) for(const hook of [0xffc0,0xff84,0xff75,0xff7a]) memory.write(hook,0xc9);
  const printed = [];
  let stubs = 0, comparisons = 0, typeCalls = 0;
  function input(text) {
    word(0xf000,0xc123);
    return loadBasicSourceLine(memory,text,{a:0x55,f:flags,bc:0x1234,de:0x5678,sp:0xf000},{bufferAddress:0xe100});
  }
  function run() {
    printed.length = 0; stubs = 0; comparisons = 0; typeCalls = 0;
    memory.write(0xf662,1);memory.write(0xf6a5,0);memory.write(0xf7b7,0);memory.write(0xfbd8,0);memory.write(0xf7c4,0);word(0xf000,0x4601);
    const state=runBasicSource(memory,{a:0x55,f:0,bc:0x1234,de:0xe400,sp:0xf000},{bufferAddress:0xe100,continueUnhandledErrors,onBios(pc,s) {
      if(pc===0x0018) printed.push(s.a);
      else if(pc===0x014a) {s.a=0;s.f=0x44;}
      else if(pc===0x00ba) stubs++;
      else if(pc===0x00d2) {}
      else if(pc===0x005f && onScreen) return onScreen(s,memory);
      else if(pc===0x005f && stubScreen) {}
      else if(pc===0x0047 && onVdpRegisterBios) return onVdpRegisterBios(pc,s,memory);
      else if((pc===0x004a || pc===0x004d) && onVramBios) return onVramBios(pc,s,memory);
      else if((pc===0x004a || pc===0x004d) && vdp) return executeBiosVram(memory,s,vdp);
      else if(pc===0x0028) { typeCalls++; Object.assign(s,getValueType(memory)); }
      else if(pc===0x0093 && psg) return executeBiosPsgWrite(memory,s,psg);
      else if(pc===0x0020) {
        comparisons++;
        return executeDcompr(memory,s);
      }
      else throw new Error(`Unsupported fixture BIOS $${pc.toString(16)}`);
      s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
    }});
    return {state, output:Uint8Array.from(printed), stubs, comparisons, typeCalls};
  }
  return { memory, input, run };
}
