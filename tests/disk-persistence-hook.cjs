const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('public/engine/boot.js','utf8');
const code=source.slice(source.indexOf('  if(project.launch?.dataDisk||'),source.indexOf('  const psg='));
for(const dos2 of [false,true]){
 const requests=[];
 const drive={writeSectorsFromSlot(){return true;},getDriveStack(d){return [{content:new Uint8Array(2048).fill(d+10)}];},getCurrentDiskNum(){return 0;}};
 const context={project:{launch:{dataDisk:true,dos2HardDisk:dos2}},projectId:'test',WMSX:{room:{diskDrive:drive}},console,Uint8Array,encodeURIComponent,XMLHttpRequest:class{open(method,url,sync){this.url=url;}setRequestHeader(){}send(body){requests.push({url:this.url,body});this.status=200;}}};
 vm.runInNewContext(code,context);
 if(dos2){drive.writeSectorsFromSlot(2,1,1,{},0);assert.equal(requests[0].body[0],12);assert.match(requests[0].url,/target=1/);}
 drive.writeSectorsFromSlot(dos2?0:1,1,1,{},0);
 assert.equal(requests.at(-1).body[0],dos2?10:11);assert.doesNotMatch(requests.at(-1).url,/target=1/);
 assert.equal(requests.at(-1).body.length,512);
}
console.log('PASS: persistence uses the actual written drive for DOS1 B and DOS2 A/B');
