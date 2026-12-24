import test from 'node:test';
import assert from 'node:assert/strict';
import {BloadError,parseBloadScreen,loadBloadScreen} from '../../src/experiments/application-basic/port6502/msx-bload.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

const image=Uint8Array.of(0xfe,0x10,0x00,0x12,0x00,0x34,0x12,0x01,0x02,0xff);
test('FE screen file loads exactly its declared little-endian range, with optional offset',()=>{
  const parsed=parseBloadScreen(image,{offset:3});
  assert.deepEqual({start:parsed.start,end:parsed.end,length:parsed.length,executionAddress:parsed.executionAddress},{start:19,end:21,length:3,executionAddress:0x1234});
  const vram=new Uint8Array(0x4000), writes=[];
  const info=loadBloadScreen({path:'test.sc2',readFile:()=>image,video:{write(a,b){vram[a]=b;writes.push(a);}}});
  assert.deepEqual(info,{start:16,end:18,length:3});assert.deepEqual(writes,[16,17,18]);
  assert.deepEqual([...vram.slice(16,19)],[1,2,255]);
});
test('missing, bad, incomplete and out-of-range data fail before any VRAM write',()=>{
  let writes=0;const video={write(){writes++;}};
  const check=(data,kind,options={})=>assert.throws(()=>loadBloadScreen({path:'x',readFile:()=>data,video,...options}),e=>e instanceof BloadError&&e.kind===kind);
  check(null,'file_not_found');check(Uint8Array.of(0xfe,1),'truncated');
  check(Uint8Array.of(0xff,0,0,0,0,0,0),'invalid_format');check(image.slice(0,-1),'truncated');
  assert.throws(()=>parseBloadScreen(Uint8Array.of(0xfd,0,0,0,0,0,0)),e=>e.kind==='invalid_format'&&e.msxErrorNumber===61);
  check(Uint8Array.of(0xfe,0xff,0x3f,0x00,0x40,0,0,1,2),'outside_vram');
  check(image,'outside_vram',{offset:-17});check(image,'unsupported_execution',{mode:'R'});
  assert.equal(writes,0);
});
test('accepts raw byte strings and ignores extra trailing bytes',()=>{
  const raw=String.fromCharCode(...image,0x7f);assert.deepEqual([...parseBloadScreen(raw).data],[1,2,255]);
  assert.throws(()=>parseBloadScreen('€'),e=>e.kind==='invalid_format');
});
test('BASIC BLOAD S reads a file and places its bytes into VRAM',()=>{
  const m=createMachine({dialect:'msx',readFile:path=>path==='X.SC2'?image:null});m.initialize();
  m.loadText('10 SCREEN 2:BLOAD "X.SC2",S,3:END');m.run();
  assert.deepEqual([19,20,21].map(a=>m.state.msxVideo.read(a)),[1,2,255]);
  const n=createMachine({dialect:'msx',readFile:path=>path==='X.SC2'?image:null});n.initialize();
  n.loadText('10 A$="X.SC2":BLOAD A$,S:END');n.run();
  assert.deepEqual([16,17,18].map(a=>n.state.msxVideo.read(a)),[1,2,255]);
});
test('BLOAD S resolves drive A without overriding a legacy literal key',()=>{
  const files=createBrowserFiles();files.importFile('X.SC2',image);
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 SCREEN 2:BLOAD "A:X.SC2",S:END');m.run();
  assert.deepEqual([16,17,18].map(a=>m.state.msxVideo.read(a)),[1,2,255]);
  const alternate=image.slice();alternate[7]=42;files.importFile('A:X.SC2',alternate);
  const n=createMachine({...files,dialect:'msx'});n.initialize();n.loadText('10 SCREEN 2:BLOAD "A:X.SC2",S:END');n.run();
  assert.deepEqual([16,17,18].map(a=>n.state.msxVideo.read(a)),[42,2,255]);
  assert.deepEqual(files.exportFile('X.SC2'),image);
});
test('BLOAD missing file is catchable and execution of machine code is explicit',()=>{
  const m=createMachine({dialect:'msx',readFile:()=>null});m.initialize();m.clearOutput();
  m.loadText('10 ON ERROR GOTO 100:BLOAD "NO.SC2",S:PRINT "CONTINUED":END\n100 PRINT ERR:RESUME NEXT');m.run();
  assert.match(m.getOutput(),/53[\s\S]*CONTINUED/);
  const n=createMachine({dialect:'msx',readFile:()=>image});n.initialize();
  n.loadText('10 BLOAD "X",R:END');assert.throws(()=>n.run(),/машинного кода/);
});
