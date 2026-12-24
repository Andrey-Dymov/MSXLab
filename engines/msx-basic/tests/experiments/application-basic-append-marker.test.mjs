import test from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('APPEND replaces EOF and the next byte, preserving the remaining tail',()=>{
 for(const [initial,writes,expected] of [
  [[65,26,67],[66],[65,66,26]],
  [[65,26,67,68,69],[66],[65,66,26,68,69]],
  [[65,26],[66],[65,66,26]],
  [[65,67],[66],[65,67,66,26]],
  [[65,26,67,68,69],[66,67],[65,66,67,26,69]],
 ]){
  const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('DATA.DAT',Uint8Array.from(initial));
  const channel=disk.openChannel('DATA.DAT','ab');for(const byte of writes)assert.equal(channel.write(byte),true);channel.close();
  assert.deepEqual([...disk.exportFile('DATA.DAT')],expected);
 }
});
