import test from 'node:test';
import assert from 'node:assert/strict';
import { createMsxVideo } from '../../src/experiments/application-basic/port6502/msx-video.mjs';

// Table addressing is also checked against WebMSX in
// tests/oracle/application-basic-screen2-webmsx-check.mjs (64 full frames).
test('SCREEN 2 follows relocated tables and their register masks', () => {
  const video=createMsxVideo();video.screen2();
  video.register(2,4);video.register(3,0x81);video.register(4,5);
  video.write(0x1100,42); // Name at x=0, y=65 in the relocated name table.
  video.write(0x2951,0x80); // Middle pattern bank and first pixel set.
  video.write(0x2051,0xe2); // Mirrored colour bank: ink 14, paper 2.
  const pixels=video.pixels();
  assert.equal(pixels[65*256],14);
  assert.equal(pixels[65*256+1],2);
});

test('VDP data address wraps at 16 KiB', () => {
  const video=createMsxVideo();video.screen2();
  video.write(0x4000,0x73);video.write(0xffff,0x42);
  assert.equal(video.read(0),0x73);
  assert.equal(video.read(0x3fff),0x42);
  assert.equal(video.read(-1),0x42);
});
