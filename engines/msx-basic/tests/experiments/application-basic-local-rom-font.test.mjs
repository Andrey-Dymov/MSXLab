import test from 'node:test';
import assert from 'node:assert/strict';
import {loadLocalRomFont,addCyrillicFallback} from '../../src/experiments/application-basic/local-rom-font.mjs';
import {encodeMsxText} from '../../src/experiments/application-basic/msx-encoding.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('prefers the local Yamaha character generator', async () => {
  const source = new Uint8Array(2048); source[65*8]=0x20;
  const result = await loadLocalRomFont(async url => {
    assert.match(url.pathname, /\.local\/reference\/fonts\/msx1-yis503iir-charset\.bin$/);
    return {ok:true,arrayBuffer:async()=>source.buffer};
  });
  assert.equal(result.source,'yamaha');
  assert.deepEqual(result.bytes,source);
});

test('missing or malformed local font leaves the existing fallback in place', async () => {
  assert.equal(await loadLocalRomFont(async()=>({ok:false})),null);
  assert.equal(await loadLocalRomFont(async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(12)})),null);
  assert.equal(await loadLocalRomFont(async()=>{throw new Error('unavailable');}),null);
});

test('falls back to PAL if Yamaha is unavailable', async () => {
  const urls=[];const source=new Uint8Array(2048);
  const result=await loadLocalRomFont(async url=>{
    urls.push(url.pathname);
    return urls.length===1?{ok:false}:{ok:true,arrayBuffer:async()=>source.buffer};
  });
  assert.equal(result.source,'pal');
  assert.match(urls[1],/msx1-pal-charset\.bin$/);
});

test('PAL characters keep their bytes while all Russian letters use the fallback', () => {
  const rom=new Uint8Array(2048).fill(0x11),fallback=new Uint8Array(2048).fill(0xa5);
  const merged=addCyrillicFallback(rom,fallback);
  for(const code of encodeMsxText('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя'))
    assert.deepEqual(merged.slice(code*8,code*8+8),fallback.slice(code*8,code*8+8));
  assert.deepEqual(merged.slice(65*8,65*8+8),rom.slice(65*8,65*8+8));
  assert.throws(()=>addCyrillicFallback(rom,new Uint8Array(1)),RangeError);
});

test('Yamaha keeps its glyphs except the three letters missing in its ROM', () => {
  const rom=new Uint8Array(2048).fill(0x11),fallback=new Uint8Array(2048).fill(0xa5);
  const merged=addCyrillicFallback(rom,fallback,'yamaha');
  for(const code of encodeMsxText('ЁёЪ'))
    assert.deepEqual(merged.slice(code*8,code*8+8),fallback.slice(code*8,code*8+8));
  for(const code of encodeMsxText('АаЯяъA'))
    assert.deepEqual(merged.slice(code*8,code*8+8),rom.slice(code*8,code*8+8));
});

test('the selected Russian font reaches both text modes and remains editable through VPOKE', () => {
  const rom=new Uint8Array(2048).fill(0x24),fallback=new Uint8Array(2048).fill(0x52);
  const patterns=addCyrillicFallback(rom,fallback,'yamaha');
  const text='Привет, Ёж! Ъъ';
  const character=encodeMsxText('Ж')[0];
  for(const [mode,base] of [[0,0x800],[1,0]]) {
    const machine=createMachine({dialect:'msx',characterPatterns:patterns});machine.initialize();
    machine.loadText(`10 SCREEN ${mode}:PRINT "${text}";:VPOKE ${base+character*8},165:END`);
    machine.run();
    assert.equal(machine.state.msxTextBuffer.text().split('\n')[0].trim(),text);
    assert.equal(machine.state.msxVideo.textPatternByte(character,0),165);
    assert.equal(machine.state.msxVideo.textPatternByte(encodeMsxText('Ё')[0],0),0x52);
    assert.equal(machine.state.msxVideo.textPatternByte(encodeMsxText('ъ')[0],0),0x24);
  }
});
