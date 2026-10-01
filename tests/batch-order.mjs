import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {moduleDependencyLevels}=await server.ssrLoadModule('/src/backend/batchOrder.ts');
 const node=(id,extra={})=>({id,name:'N'+id,title:'',address:0x8000+id,group:0,named:false,documented:false,...extra});
 const edge=(from,to,kind='call')=>({from,to,kind,command:kind.toUpperCase()});
 const graph=(nodes,edges)=>({nodes,edges,groupNames:['Module','External']});
 const chain=graph([node(0),node(1),node(2)],[edge(0,1),edge(1,2)]);
 assert.deepEqual([...moduleDependencyLevels(chain,0)],[[0,2],[1,1],[2,0]],'Callee precedes its caller throughout a chain');
 const popularCaller=graph([0,1,2,3,4].map(id=>node(id)),[edge(1,0),edge(2,0),edge(3,0),edge(0,4)]);
 const popularLevels=moduleDependencyLevels(popularCaller,0);
 assert.equal(popularLevels.get(4),0);assert.equal(popularLevels.get(0),1,'A heavily called procedure still follows its own dependency');
 assert.equal(popularLevels.get(1),2);
 const knownBridge=graph([node(11),node(22,{named:true,documented:true}),node(33)],[edge(11,22),edge(22,33)]);
 assert.deepEqual([...moduleDependencyLevels(knownBridge,0)],[[11,2],[22,1],[33,0]],'Known procedures must not break dependency paths');
 const cycle=graph([0,1,2,3].map(id=>node(id)),[edge(0,1),edge(1,2,'jp'),edge(2,1,'jr'),edge(2,3),edge(3,3)]);
 assert.deepEqual([...moduleDependencyLevels(cycle,0)],[[0,2],[1,1],[2,1],[3,0]],'Mutually recursive blocks share a level after their dependencies');
 const data=graph([node(0),node(1,{kind:'data'}),node(2,{kind:'data'}),node(3,{kind:'data'})],[edge(0,1,'read'),edge(0,2,'write'),edge(0,3,'address')]);
 assert.deepEqual([...moduleDependencyLevels(data,0)],[[0,1],[1,0],[2,0],[3,0]],'Data dependencies precede consumers for every reference kind');
 const external=graph([node(0),node(1),node(2,{group:1})],[edge(0,2),edge(2,1)]);
 assert.deepEqual([...moduleDependencyLevels(external,0)],[[0,0],[1,0]],'External and disconnected nodes impose no local ordering');
 assert.deepEqual([...moduleDependencyLevels(external,2)],[],'Empty module');
 const before=JSON.stringify(cycle);moduleDependencyLevels(cycle,0);assert.equal(JSON.stringify(cycle),before,'Layout and graph inputs stay unchanged');
 console.log('PASS batch order: callees first, known bridges, cycles, data references, external modules and immutable graph');
}finally{await server.close();}
