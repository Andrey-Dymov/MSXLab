import test from 'node:test';
import assert from 'node:assert/strict';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function memoryStorage(){
 const data=new Map();return {get length(){return data.size;},key:i=>[...data.keys()][i]??null,
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
test('binary write round-trips bytes and clears earlier UTF-8 text metadata',()=>{
 const storage=memoryStorage(),files=createBrowserFiles(storage),original=new TextEncoder().encode('Привет');
 files.importTextFile('DATA.BIN',original);
 assert.deepEqual(files.exportFile('DATA.BIN'),original);
 const bytes=Uint8Array.of(0xfe,0,1,2,1,0x80,0xff,0x0d,0x0a);
 assert.equal(files.writeBinaryFile('A:DATA.BIN',bytes),true);
 assert.deepEqual(files.exportFile('DATA.BIN'),bytes);
 assert.deepEqual(createBrowserFiles(storage).exportFile('DATA.BIN'),bytes);
 assert.equal(files.writeFile('TEXT.TXT','A\r\n B'),true);
 assert.equal(files.readFile('TEXT.TXT'),'A\r\n B');
 assert.throws(()=>files.writeBinaryFile('DATA.BIN','not bytes'),TypeError);
 assert.deepEqual(files.exportFile('DATA.BIN'),bytes);
});
test('binary write supports an in-memory disk and A: path',()=>{
 const files=createBrowserFiles({getItem(){throw Error('blocked')}}),bytes=Uint8Array.of(0,255,128,26);
 assert.equal(files.writeBinaryFile('A:RAW.BIN',bytes),true);
 assert.deepEqual(files.exportFile('RAW.BIN'),bytes);
});
