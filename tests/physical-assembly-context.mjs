import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {buildPhysicalAssemblyContext}=await server.ssrLoadModule('/src/backend/physical-assembly-context.ts');
 const {resolveSymbol,library}=await server.ssrLoadModule('/src/backend/library.ts');
 const slot={id:'3.2',primary:3,secondary:2,expanded:true,format:'Mapper RAM',kind:'ram',size:131072,start:0,end:65535,bankCount:8,banks:[0,4,6,7],activePages:[1,2,3]};
 const bios={id:'0',primary:0,secondary:null,expanded:false,format:'MSX BIOS',kind:'rom',size:32768,start:0,end:32767,activePages:[0]};
 const snapshot={pages:[{start:0,end:65535,slot:'3.2',format:'RAM'}],memorySlots:{primaryConfig:252,columns:[bios,slot]},cpu:Array(65536).fill(0),registers:{PC:0x4000},vdpRegisters:[1,2],video:{frame:20,line:10}};
 const label=(name,scope,space='cpu')=>({id:name,name,address:0x4000,end:0x4000,type:'LABEL',space,comment:'',...(scope?{memoryScope:scope}:{})});
 const labels=[label('GLOBAL'),label('SLOT',{primary:3,secondary:2}),label('BANK5',{primary:3,secondary:2,bank:5}),label('BANK4',{primary:3,secondary:2,bank:4}),label('OTHER',{primary:1,secondary:null}),label('VRAM',undefined,'vram')];
 const memory=Array(65536).fill(0);memory[0x4000]=0xc9;
 const before=JSON.stringify({snapshot,labels,memory});
 const ctx=buildPhysicalAssemblyContext(snapshot,slot,1,5,memory,labels);
 assert.deepEqual(ctx.scope,{primary:3,secondary:2,bank:5});
 assert.deepEqual(ctx.labels.map(l=>l.name),['BANK5']);
 assert.deepEqual(ctx.snapshot.memorySlots.columns.find(c=>c.id===slot.id).banks,[5,5,5,5]);
 assert.deepEqual(ctx.snapshot.memorySlots.columns.find(c=>c.id===bios.id).activePages,[]);
 assert.equal(resolveSymbol(0x4000,'cpu',[labels[0],labels[2]],snapshot).name,'GLOBAL');
 assert.equal(resolveSymbol(0x4000,'cpu',[labels[0],labels[2]],ctx.snapshot).name,'BANK5');
 assert.equal(resolveSymbol(0x4000,'cpu',ctx.labels,ctx.snapshot).name,'BANK5');
 assert.equal(resolveSymbol(0x4000,'cpu',[{...labels[1],id:'a-slot'},{...labels[2],id:'z-bank'}],ctx.snapshot).name,'BANK5','Bank-specific label wins regardless of label id');
 assert.equal(ctx.snapshot.cpu[0x4000],0xc9);assert.equal(ctx.snapshot.cpu[0],0);
 assert.notEqual(ctx.snapshot.cpu,memory);assert.equal(ctx.snapshot.registers,snapshot.registers);
 const bmem=Array(65536).fill(0),entry=library.find(e=>e.type==='symbol'&&e.name==='CHPUT'&&e.scope==='bios');
 assert.ok(entry);bmem[entry.address]=0xc3;bmem[entry.address+1]=0x34;bmem[entry.address+2]=0x12;
 // A stale real CPU jump must never leak into the physical slot view.
 snapshot.cpu[entry.address]=0xc3;snapshot.cpu[entry.address+1]=0x78;snapshot.cpu[entry.address+2]=0x16;
 const biosBefore=JSON.stringify(snapshot);
 const bctx=buildPhysicalAssemblyContext(snapshot,bios,0,99,bmem,[label('BAD_BANK',{primary:0,secondary:null,bank:99})]);
 assert.deepEqual(bctx.scope,{primary:0,secondary:null});assert.equal(bctx.labels.length,0);
 assert.deepEqual(bctx.snapshot.memorySlots.columns.find(c=>c.id===bios.id).activePages,[0,1]);
 assert.deepEqual(bctx.snapshot.memorySlots.columns.find(c=>c.id===slot.id).activePages,[2,3]);
 assert.equal(resolveSymbol(entry.address,'cpu',[],snapshot),undefined);
 assert.equal(resolveSymbol(entry.address,'cpu',[],bctx.snapshot).name,'CHPUT');
 assert.equal(resolveSymbol(0x1234,'cpu',[],bctx.snapshot).name,'CHPUT.impl');
 assert.equal(resolveSymbol(0x1678,'cpu',[],bctx.snapshot),undefined);
 assert.equal(JSON.stringify(snapshot),biosBefore);
 // Restore only the deliberate test fixture edit before checking the original inputs.
 snapshot.cpu[entry.address]=0;snapshot.cpu[entry.address+1]=0;snapshot.cpu[entry.address+2]=0;
 assert.equal(JSON.stringify({snapshot,labels,memory}),before);
 assert.throws(()=>buildPhysicalAssemblyContext(snapshot,slot,4,5,memory,labels),RangeError);
 console.log('PASS physical assembly context: inactive bank, scoped precedence, any-bank labels, BIOS names and implementation jumps, immutable physical bytes and CPU state');
}finally{await server.close();}
