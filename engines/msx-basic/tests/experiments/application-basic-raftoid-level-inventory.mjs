// Read-only synthetic-independent inventory of a local disk image; no execution.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const py=String.raw`import json,struct,sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z: b=z.read(sys.argv[2])
sector=struct.unpack_from('<H',b,11)[0]; reserved=struct.unpack_from('<H',b,14)[0]; fat=b[16]; total=struct.unpack_from('<H',b,17)[0]; size=struct.unpack_from('<H',b,22)[0]; start=(reserved+fat*size)*sector
entries=[]
for i in range(total):
 e=b[start+i*32:start+i*32+32]
 if len(e)!=32 or not e[0]: break
 if e[0]==229 or e[11]&8: continue
 name=e[:8].decode('ascii','replace').strip()+'.'+e[8:11].decode('ascii','replace').strip()
 if name=='RAFTOID.BLD': entries.append({'name':name,'size':int.from_bytes(e[28:32],'little'),'directory':bool(e[11]&16)})
print(json.dumps(entries))`;
const root=JSON.parse(execFileSync('python3',['-c',py,'context/programs-msx-basic/plattysoft-msx.zip','MSX-develop/raftoid/output/raftoid.dsk'],{encoding:'utf8'}));
console.log(JSON.stringify({image:'raftoid/output/raftoid.dsk',entries:root}));assert.equal(root.length,1);assert.equal(root[0].directory,false);
