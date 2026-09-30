import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {labelSection,groupLabels,librarySection}=await server.ssrLoadModule('/src/backend/labelSections.ts');
 const label=(address,overrides={})=>({id:String(address),name:'TEST',type:'COMMENT',space:'cpu',address,end:address,comment:'',...overrides});
 const snapshot={pages:[{start:0,end:0x3fff,slot:'0',format:'BIOS'},{start:0x4000,end:0x7fff,slot:'3.2',format:'DiskPatch'},{start:0x8000,end:0xffff,slot:'3.0',format:'RAMNormal'}],memorySlots:{columns:[{primary:0,secondary:null,format:'BIOS',kind:'rom'},{primary:3,secondary:2,format:'DiskPatch',kind:'rom'},{primary:3,secondary:0,format:'RAMNormal',kind:'ram'}]}};
 assert.equal(labelSection(label(0xc56),snapshot),'bios');
 assert.equal(labelSection(label(0x4567),snapshot),'disk');
 assert.equal(labelSection(label(0x4567,{memoryScope:{primary:0,secondary:null}}),snapshot),'basic');
 assert.equal(labelSection(label(0xc56,{memoryScope:{primary:3,secondary:0}}),snapshot),'program');
 assert.equal(labelSection(label(0xc56,{memoryScope:{primary:1,secondary:null}}),snapshot),'other');
 assert.equal(labelSection(label(0xfc4a),snapshot),'system');
 assert.equal(labelSection(label(0xbdb6),snapshot),'program');
 assert.equal(labelSection(label(0xc56,{space:'rom'}),snapshot),'program');
 assert.equal(labelSection(label(0xc56,{space:'vram'}),snapshot),'other');
 assert.equal(labelSection(label(0xc56),null),'other');
 assert.equal(librarySection({space:'io',scope:'hardware'}),'hardware');
 assert.equal(librarySection({space:'cpu',scope:'workspace'}),'system');
 const input=[label(0x9000),label(0xc57),label(0x8000),label(0xc56)];const groups=groupLabels(input,snapshot);
 assert.deepEqual(groups.map(g=>g.id),['bios','program']);assert.deepEqual(groups[1].labels.map(l=>l.address),[0x8000,0x9000]);assert.equal(input[0].address,0x9000);
 console.log('PASS section classification: active and inactive slots, disk vs BASIC, file offsets, program data, system symbols, unknown mappings, sorted nonempty groups');
}finally{await server.close();}
