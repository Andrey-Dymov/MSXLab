// Read only two text members and archive directory metadata. No binaries,
// music, sound, BASIC execution, extraction, or changes to the archive.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
const archive='context/programs-msx-basic/plattysoft-msx.zip';
const top='MSX-develop/spacecat/msxbas2rom/spacecat.bas';
const included='MSX-develop/spacecat/msxbas2rom/levels.inc';
const py=String.raw`import json,sys,zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
 print(json.dumps({'names':z.namelist(),'source':z.read(sys.argv[2]).decode('latin1'),'include':z.read(sys.argv[3]).decode('latin1')}))`;
const data=JSON.parse(execFileSync('python3',['-c',py,archive,top,included],{encoding:'utf8'}));
const members=new Set(data.names.map(x=>x.toLowerCase()));
const directives=text=>text.split(/\r\n|\n|\r/).flatMap(line=>{const m=/^\s*(FILE|INCLUDE)\s+"([^"\r\n]+)"/i.exec(line);return m?[{kind:m[1].toUpperCase(),name:m[2]}]:[];});
const topDirectives=directives(data.source),nested=directives(data.include),includes=topDirectives.filter(x=>x.kind==='INCLUDE');
assert.deepEqual(includes.map(x=>x.name),['levels.inc']);assert.equal(nested.some(x=>x.kind==='INCLUDE'),false);
const refs=[...topDirectives.filter(x=>x.kind==='FILE').map(x=>[top,x.name]),...nested.filter(x=>x.kind==='FILE').map(x=>[included,x.name])];
const missing=refs.filter(([from,name])=>!members.has(path.posix.normalize(path.posix.join(path.posix.dirname(from),name)).toLowerCase())).map(([,name])=>name);
console.log(JSON.stringify({topFileCount:refs.length-nested.length,includeCount:includes.length,nestedFileCount:nested.length,missingCount:missing.length,missing}));
assert.equal(missing.length,0);
