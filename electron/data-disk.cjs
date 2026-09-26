// A project-owned, writable B: disk. Boot/build bundles remain immutable.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const queues=new Map();
async function write(dir,sector,bytes,target=false){
 const capacity=target?16*1024*1024:737280;
 if(!Number.isInteger(sector)||sector<0||!Buffer.isBuffer(bytes)||!bytes.length||bytes.length%512||bytes.length>32768||sector*512+bytes.length>capacity)throw Error('Invalid data disk write');
 const pending=(queues.get(dir)||Promise.resolve()).catch(()=>{}).then(async()=>{
  const project=JSON.parse(await fs.readFile(path.join(dir,'project.json'),'utf8'));
  if((target?project.launch?.dos2HardDisk:project.launch?.dataDisk)!==true)throw Error('Project has no writable data disk');
  const file=path.join(dir,'data',target?'target.dsk':'tables.dsk');
  if(target){
   // The destination is a disposable copy, written at sector boundaries.
   // Do not rewrite a 16 MiB backing file for every 512-byte DOS transfer.
   const handle=await fs.open(file,'r+');
   try{
    if((await handle.stat()).size!==capacity)throw Error('Invalid target disk size');
    const result=await handle.write(bytes,0,bytes.length,sector*512);
    if(result.bytesWritten!==bytes.length)throw Error('Short target disk write');
    await handle.sync();
   }finally{await handle.close();}
   return;
  }
  const disk=await fs.readFile(file);
  if(disk.length!==737280)throw Error('Invalid data disk size');
  bytes.copy(disk,sector*512);
  const temp=file+'.'+crypto.randomUUID()+'.tmp';
  try{await fs.writeFile(temp,disk);await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}
 });
 queues.set(dir,pending);pending.finally(()=>{if(queues.get(dir)===pending)queues.delete(dir);}).catch(()=>{});return pending;
}
async function prepareDOS2(dir,project){
 if(!project.launch?.dos2HardDisk)return;
 const bootPath=path.resolve(dir,project.disk);
 if(!bootPath.startsWith(dir+path.sep))throw Error('Invalid boot disk path');
 const boot=await fs.readFile(bootPath),file=path.join(dir,'data','target.dsk');
 const disk=await fs.readFile(file);
 if(boot.length!==737280||disk.length!==16*1024*1024||disk.readUInt32LE(454)!==1||disk.readUInt32LE(458)!==1440)throw Error('Invalid DOS2 target geometry');
 if(disk.subarray(512,512+737280).equals(boot))return;
 // Publish the previous result before resetting the expendable boot/copy target.
 const archive=path.join(dir,'data','results');await fs.mkdir(archive,{recursive:true});
 const name='A-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomUUID()+'.dsk';
 const saved=await fs.open(path.join(archive,name),'wx');
 try{await saved.writeFile(disk.subarray(512,512+737280));await saved.sync();}finally{await saved.close();}
 boot.copy(disk,512);
 const temp=file+'.'+crypto.randomUUID()+'.tmp';
 try{await fs.writeFile(temp,disk);await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}
}
module.exports={write,prepareDOS2};
