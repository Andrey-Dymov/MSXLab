const fs=require('node:fs/promises'),path=require('node:path');
function extract(input){
 const b=Buffer.from(input);if(b.length<512||b.length>32*1024*1024)throw Error('Unsupported disk size');
 let base=0,limit=b.length;
 if(b.readUInt16LE(11)!==512){
  if(b[510]!==85||b[511]!==170)throw Error('Not a FAT disk');
  const parts=[];for(let i=446;i<510;i+=16)if([1,4,6,14].includes(b[i+4]))parts.push({start:b.readUInt32LE(i+8)*512,size:b.readUInt32LE(i+12)*512});
  if(parts.length!==1)throw Error('Expected one FAT partition');
  base=parts[0].start;limit=base+parts[0].size;if(base<512||base+parts[0].size>b.length)throw Error('Invalid partition');
 }
 const u=o=>b.readUInt16LE(base+o),spc=b[base+13],reserved=u(14),copies=b[base+16],entries=u(17),sectors=u(19)||b.readUInt32LE(base+32),fatSectors=u(22);
 const rootSector=reserved+copies*fatSectors,dataSector=rootSector+Math.ceil(entries*32/512),clusters=Math.floor((sectors-dataSector)/spc);
 if(u(11)!==512||!spc||spc>128||(spc&(spc-1))||!reserved||!copies||copies>2||!entries||!fatSectors||clusters<1||clusters>=65525||base+sectors*512>limit)throw Error('Unsupported FAT geometry');
 const bits=clusters<4085?12:16,fat=b.subarray(base+reserved*512,base+(reserved+fatSectors)*512);
 if(Math.ceil((clusters+2)*bits/8)>fat.length)throw Error('Truncated FAT');
 for(let i=1;i<copies;i++)if(!fat.equals(b.subarray(base+(reserved+i*fatSectors)*512,base+(reserved+(i+1)*fatSectors)*512)))throw Error('FAT copies differ; finish disk operations before exporting');
 const used=new Set(),paths=new Set(),result=[];let count=0;
 const link=c=>{const o=bits===12?c+Math.floor(c/2):c*2,v=fat.readUInt16LE(o);return bits===16?v:c&1?v>>4:v&4095;};
 function chain(c){const chunks=[];while(c<(bits===12?0xff8:0xfff8)){
  if(c<2||c>=clusters+2||used.has(c))throw Error('Invalid or shared cluster chain');used.add(c);
  const o=base+(dataSector+(c-2)*spc)*512;chunks.push(b.subarray(o,o+spc*512));c=link(c);
 }return Buffer.concat(chunks);}
 function walk(raw,parent,depth){
  if(depth>32)throw Error('Directory nesting too deep');
  for(let o=0;o+32<=raw.length;o+=32){const e=raw.subarray(o,o+32);if(!e[0])break;if(e[0]===229||e[11]===15||e[11]&8)continue;
   const stem=e.subarray(0,8).toString('latin1').trimEnd(),ext=e.subarray(8,11).toString('latin1').trimEnd();if(stem==='.'||stem==='..')continue;
   const name=stem+(ext?'.'+ext:'');if(!stem||/[\x00-\x1f/\\:]/.test(name)||name==='.'||name==='..')throw Error('Unsafe file name');
   const relative=parent?parent+'/'+name:name,key=relative.toLowerCase().normalize('NFC');if(paths.has(key)||++count>10000)throw Error('Duplicate name or too many files');paths.add(key);
   const first=e.readUInt16LE(26),size=e.readUInt32LE(28),dir=!!(e[11]&16);if(e.readUInt16LE(20))throw Error('Unsupported cluster reference');
   const content=first?chain(first):Buffer.alloc(0);if(dir&&!first||size>content.length)throw Error('Truncated file');
   result.push({path:relative,directory:dir,content:dir?null:content.subarray(0,size)});if(dir)walk(content,relative,depth+1);
  }
 }
 walk(b.subarray(base+rootSector*512,base+rootSector*512+entries*32),'',0);return result;
}
async function save(downloads,drive,input){
 if(!['A','B'].includes(drive))throw Error('Choose disk A or B');
 if(!Array.isArray(input)&&!Buffer.isBuffer(input)&&!(input instanceof Uint8Array))throw Error('Invalid disk bytes');
 if(input.length>32*1024*1024)throw Error('Disk too large');
 if(Array.isArray(input)&&input.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Invalid disk bytes');
 const items=extract(input);const folder=await fs.mkdtemp(path.join(downloads,'MSX-Disk-'+drive+'-'));
 try{for(const item of items){const dest=path.join(folder,item.path);if(item.directory)await fs.mkdir(dest);else await fs.writeFile(dest,item.content,{flag:'wx'});}}
 catch(e){await fs.rm(folder,{recursive:true,force:true});throw e;}
 return {path:folder,files:items.filter(x=>!x.directory).length,directories:items.filter(x=>x.directory).length};
}
module.exports={extract,save};
