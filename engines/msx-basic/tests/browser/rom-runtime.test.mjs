import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePalRom, runRomBasic } from '../../src/browser/rom-runtime.mjs';

test('experimental runtime rejects absent, truncated and incorrect ROMs', async () => {
  await assert.rejects(validatePalRom(undefined), /32 КБ/);
  await assert.rejects(validatePalRom(new Uint8Array(42)), /32 КБ/);
  await assert.rejects(validatePalRom(new Uint8Array(0x8000)), /не проверенный ROM/);
  await assert.rejects(runRomBasic('10 PRINT 1+1\n20 END', new Uint8Array(0x8000)), /не проверенный ROM/);
});
