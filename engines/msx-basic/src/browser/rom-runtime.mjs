// Experimental adapter for a narrow, verified BASIC source/RUN path.
// This sets up a synthetic environment; it is not the machine's cold boot.
import { Memory } from '../core/memory.mjs';
import { executeDcompr } from '../core/bios-dcompr.mjs';
import { getValueType } from '../rom/value-type.mjs';
import { loadBasicSourceLine, runBasicSource } from '../rom/basic-program-runtime.mjs';

const PAL_SHA1 = 'e998f0c441f4f1800ef44e42cd1659150206cf79';

export async function validatePalRom(rom) {
  if (!(rom instanceof Uint8Array) || rom.length !== 0x8000) throw new Error('Нужен ROM MSX1 PAL размером 32 КБ.');
  const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-1', rom));
  const hash = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  if (hash !== PAL_SHA1) throw new Error('Это не проверенный ROM MSX1 PAL.');
}

export async function runRomBasic(source, rom) {
  await validatePalRom(rom);
  if (typeof source !== 'string') throw new TypeError('Программа должна быть текстом.');
  const lines = source.split(/\r?\n/).filter(line => line.trim());
  if (!lines.length || lines.some(line => !/^\s*\d+/.test(line))) throw new Error('Введите программу с номерами строк.');
  const memory = new Memory();
  memory.buffer(0, 0x8000).set(rom);
  memory.write(0xffff, 0xff);
  const word = (p,v) => { memory.write(p,v & 255); memory.write(p+1,v >>> 8); };
  for (const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52]) memory.write(hook,0xc9);
  for (const hook of [0xffb1,0xfefd,0xff02,0xff07]) memory.write(hook,0xc9);
  memory.write(0xf3b0,40);memory.write(0xf678,0x7a);memory.write(0xf679,0xf6);memory.write(0xf69b,0);memory.write(0xf69c,0xe0);memory.write(0xf6aa,0);memory.write(0xf6a9,0);word(0xf6af,0xa5a5);memory.write(0xf415,0);memory.write(0xf87c,1);memory.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
  for (const line of lines) {
    word(0xf000,0xc123);
    loadBasicSourceLine(memory,line,{a:0x55,f:0,bc:0x1234,de:0x5678,sp:0xf000},{bufferAddress:0xe100});
  }
  memory.write(0xf662,1);memory.write(0xf6a5,0);memory.write(0xf7b7,0);memory.write(0xfbd8,0);memory.write(0xf7c4,0);word(0xf000,0x4601);
  const printed=[];
  runBasicSource(memory,{a:0x55,f:0,bc:0x1234,de:0xe400,sp:0xf000},{bufferAddress:0xe100,continueUnhandledErrors:true,onBios(pc,s) {
    if (pc===0x0018) printed.push(s.a);
    else if (pc===0x014a) { s.a=0; s.f=0x44; }
    else if (pc===0x0020) return executeDcompr(memory,s);
    else if (pc===0x0028) Object.assign(s,getValueType(memory));
    else if (pc!==0x00ba && pc!==0x00d2) throw new Error(`Неподдерживаемый вызов BIOS $${pc.toString(16).toUpperCase().padStart(4,'0')}`);
    s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
  }});
  return String.fromCharCode(...printed).replace(/\r\n/g,'\n');
}
