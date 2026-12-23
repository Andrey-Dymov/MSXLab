// Diagnostic only: prepare synthetic BASIC RAM and report the runtime boundary.
// This does not execute WebMSX or prove a complete user-facing program works.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Memory } from '../../../src/core/memory.mjs';
import { loadBasicSourceLine, runBasicSource } from '../../../src/rom/basic-program-runtime.mjs';
import { executeDcompr } from '../../../src/core/bios-dcompr.mjs';

if (!process.env.MSX_BASIC_ROM_PATH) throw new Error('Set MSX_BASIC_ROM_PATH to the MSX1 PAL BIOS');
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
if (createHash('sha1').update(rom).digest('hex') !== 'e998f0c441f4f1800ef44e42cd1659150206cf79') throw new Error('Unexpected ROM');
const memory = new Memory();
memory.buffer(0, 0x8000).set(rom);
const word = (address, value) => { memory.write(address, value & 255); memory.write(address + 1, (value >> 8) & 255); };
for (const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xff75,0xff7a,0xffa2,0xfef8,0xff9d,0xfee9,0xff52]) memory.write(hook, 0xc9);
for (const [address,value] of [[0xf3b0,40],[0xf678,0x7a],[0xf679,0xf6],[0xf69b,0],[0xf69c,0xe0],[0xf6aa,0],[0xf6a9,0],[0xf415,0],[0xf87c,1],[0xf85f,0]]) memory.write(address, value);
for (const [address,value] of [[0xf6af,0xa5a5],[0xf674,0xee00],[0xf672,0xed00],[0xf676,0xe200],[0xe200,0],[0xf6c2,0xe202]]) word(address,value);
try {
  for (const text of ['10 PRINT SIN(1)', '20 END']) {
    word(0xf000,0xc123); memory.write(0xe0ff,0);
    const state = loadBasicSourceLine(memory,text,{a:0x55,f:0,bc:0x1234,de:0x5678,sp:0xf000},{bufferAddress:0xe100});
    console.log(`Input ${text}: PC=$${state.pc.toString(16).toUpperCase()}`);
  }
  for (const [address,value] of [[0xf662,1],[0xf6a5,0],[0xf7b7,0],[0xfbd8,0],[0xf7c4,0],[0xe0ff,0]]) memory.write(address,value);
  word(0xf000,0x4601);
  for (const [i,c] of [...'RUN'].entries()) memory.write(0xe100+i,c.charCodeAt(0));
  memory.write(0xe103,0);
  const state = runBasicSource(memory,{a:0x55,f:0,bc:0x1234,de:0xe400,sp:0xf000},{bufferAddress:0xe100,onBios(pc,s,m) {
    if (pc===0x0020) return executeDcompr(m,s);
    if (![0x014a,0x0018,0x00ba].includes(pc)) throw new Error(`Unexpected BIOS $${pc.toString(16)}`);
    s.pc=m.read(s.sp)|(m.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;
    if (pc===0x014a){s.a=0;s.f=0x44;} return s;
  }});
  console.log(`Returned PC=$${state.pc.toString(16).toUpperCase()}`);
} catch (error) {
  if (error.name !== 'BasicRuntimeBoundaryError') throw error;
  console.log(`${error.name}: PC=$${error.pc.toString(16).toUpperCase()}`);
}
