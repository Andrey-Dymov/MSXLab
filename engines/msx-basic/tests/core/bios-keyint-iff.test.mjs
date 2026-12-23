import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosKeyInterruptTimer } from '../../src/core/bios-keyint-timer.mjs';
import { returnBiosKeyInterrupt } from '../../src/core/bios-keyint-return.mjs';

// PAL BIOS $0C56 and $0D10 contain EI (FB). Zilog Z80 CPU User Manual,
// UM0080: EI sets IFF1 and IFF2; interrupt acceptance clears both.
test('IRQ timer EI enables both flip-flops; a later entry does not execute EI', () => {
  const memory = new Memory();
  memory.write(0xfca2, 2);
  const input = {pc:0x0c56,sp:0xf000,hl:0,de:0,bc:0,a:0x80,f:0,iff1:false,iff2:false};
  const first = stepBiosKeyInterruptTimer(memory,input);
  assert.equal(first.pc,0x0c73);
  assert.equal(first.iff1,true);
  assert.equal(first.iff2,true);
  const continuation = stepBiosKeyInterruptTimer(memory,{...input,pc:0x0c62});
  assert.equal(continuation.iff1,false);
  assert.equal(continuation.iff2,false);
});

test('IRQ return EI enables both flip-flops while restoring saved state', () => {
  const memory = new Memory();
  // Ten saved register words followed by the return address.
  for (let n=0;n<11;n++) {memory.write(0xf000+2*n,n);memory.write(0xf001+2*n,0);}
  const state = returnBiosKeyInterrupt(memory,{pc:0x0d02,sp:0xf000,a:0,f:0,
    af2:0,bc:0,de:0,hl:0,bc2:0,de2:0,hl2:0,iff1:false,iff2:false});
  assert.equal(state.pc,10);
  assert.equal(state.sp,0xf016);
  assert.equal(state.iff1,true);
  assert.equal(state.iff2,true);
});
