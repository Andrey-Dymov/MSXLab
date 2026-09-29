const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {extract,save}=require('../electron/disk-export.cjs');
function fixture(bits=12){
 const n=bits===12?1440:8192,fats=bits===12?3:32,b=Buffer.alloc(n*512),root=1+2*fats,data=root+7;
 b.writeUInt16LE(512,11);b[13]=bits===12?2:1;b.writeUInt16LE(1,14);b[16]=2;b.writeUInt16LE(112,17);b.writeUInt16LE(n,19);b.writeUInt16LE(fats,22);
 function link(c,v){for(const base of [512,(1+fats)*512]){const o=base+(bits===12?c+Math.floor(c/2):c*2);if(bits===16)b.writeUInt16LE(v,o);else{const old=b.readUInt16LE(o);b.writeUInt16LE(c&1?(old&15)|(v<<4):(old&0xf000)|v,o);}}}
 const pos=c=>(data+(c-2)*b[13])*512;
 function entry(o,name,c,size,attr=0){b.write(name,o,'ascii');b[o+11]=attr;b.writeUInt16LE(c,o+26);b.writeUInt32LE(size,o+28);}
 link(2,bits===12?0xfff:0xffff);link(3,bits===12?0xfff:0xffff);
 entry(root*512,'FOLDER     ',2,0,16);entry(root*512+32,'EMPTY   TXT',0,0);
 entry(pos(2),'CHILD   BIN',3,4);Buffer.from([0,255,128,42]).copy(b,pos(3));
 return {b,root,pos,link};
}
(async()=>{
 for(const bits of [12,16]){const {b}=fixture(bits),items=extract(b);assert.deepEqual(items.map(x=>x.path),['FOLDER','FOLDER/CHILD.BIN','EMPTY.TXT']);assert.deepEqual(items[1].content,Buffer.from([0,255,128,42]));}
 let f=fixture();f.link(3,3);assert.throws(()=>extract(f.b),/chain/);
 f=fixture();f.b.write('../BAD  ',f.root*512,'ascii');assert.throws(()=>extract(f.b),/Unsafe/);
 f=fixture();f.b[2048+4]^=1;assert.throws(()=>extract(f.b),/FAT copies/);
 f=fixture();f.b.writeUInt32LE(2000,f.pos(2)+28);assert.throws(()=>extract(f.b),/Truncated/);
 const disk=fixture().b,hard=Buffer.alloc(disk.length+512);hard[510]=85;hard[511]=170;hard[450]=1;hard.writeUInt32LE(1,454);hard.writeUInt32LE(disk.length/512,458);disk.copy(hard,512);assert.equal(extract(hard).length,3);hard.writeUInt32LE(1,458);assert.throws(()=>extract(hard),/geometry/);
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'msx-export-test-'));
 try{const before=Buffer.from(disk),a=await save(tmp,'A',disk),b=await save(tmp,'A',disk);assert.notEqual(a.path,b.path);assert.equal(a.files,2);assert.deepEqual(await fs.readFile(path.join(a.path,'FOLDER/CHILD.BIN')),Buffer.from([0,255,128,42]));assert.deepEqual(disk,before);await assert.rejects(save(tmp,'../',disk));}finally{await fs.rm(tmp,{recursive:true,force:true});}
 const source=await fs.readFile(path.join(__dirname,'../public/engine/boot.js'),'utf8');const block=source.slice(source.indexOf("if(command==='diskImage')"),source.indexOf("else if(command==='writeMemory')"));
 for(const dos2 of [false,true])for(const drive of ['A','B']){
  const expected=dos2?(drive==='A'?2:0):(drive==='A'?0:1);let index;
  const ctx={command:'diskImage',args:{drive},project:{launch:{dos2HardDisk:dos2}},WMSX:{room:{diskDrive:{getDriveStack:d=>{index=d;return [{content:[0]},{content:[1,2,3]}];},getCurrentDiskNum:()=>1}}}};
  vm.runInNewContext(block,ctx);assert.equal(index,expected);assert.deepEqual(Array.from(ctx.result),[1,2,3]);
 }
 console.log('PASS FAT12/FAT16, nested/binary/empty files, invalid chains/names/FAT, partition, unique exports, current mounted disk mapping');
})();
