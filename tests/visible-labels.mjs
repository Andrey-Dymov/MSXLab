import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {visibleLabels,memoryScopeAt,mergeVerifiedLabelAliases}=await server.ssrLoadModule('/src/backend/visibleLabels.ts');
 const global={id:'cpu',space:'cpu',address:0x963c,end:0x9687,type:'PROC',name:'PROC_963C',title:'CPU title',comment:'CPU description'};
 const physical={...global,id:'physical',name:'DECODE_INDEXED_OPCODE',memoryScope:{primary:3,secondary:0},title:'Slot title',comment:'Slot description'};
 const other={...physical,id:'other',name:'OTHER_BANK',memoryScope:{primary:3,secondary:0,bank:2}};
 const map={memorySlots:{columns:[{primary:3,secondary:0,activePages:[2],banks:[0,0,1,0],bankCount:4}]}};
 assert.deepEqual(visibleLabels([global,physical,other],map),[physical]);
 assert.deepEqual(memoryScopeAt(0x963c,map),{primary:3,secondary:0,bank:1});
 assert.deepEqual(visibleLabels([global,physical,other],{memorySlots:{columns:[]}}),[global]);
 const exact={...physical,id:'bank1',memoryScope:{primary:3,secondary:0,bank:1}};
 assert.deepEqual(visibleLabels([global,physical,other,exact],map),[exact]);
 const before=JSON.stringify([global,physical,other]);
 const merged=mergeVerifiedLabelAliases([global,physical,other],[{cpuId:'cpu',physicalId:'physical'}]);
 assert.equal(merged.length,2);assert.equal(merged[0].name,'DECODE_INDEXED_OPCODE');assert.equal(merged[0].id,'physical');assert.equal(merged[0].title,'Slot title');assert.match(merged[0].description,/CPU description/);assert.match(merged[0].description,/Slot description/);assert.ok(merged[0].mergedAnnotations.some(l=>l.id==='cpu'&&!l.memoryScope));assert.deepEqual(merged[1],other);assert.equal(JSON.stringify([global,physical,other]),before);
 assert.throws(()=>mergeVerifiedLabelAliases([global,{...physical,end:0x9700}],[{cpuId:'cpu',physicalId:'physical'}]));
 console.log('PASS CPU/slot visibility, bank precedence, fallback on mapping switch, verified merge preserves originals and other banks');
}finally{await server.close();}
