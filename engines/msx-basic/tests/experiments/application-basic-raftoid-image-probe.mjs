// Isolated diagnostic: genuine Raftoid disk files stay in a private in-memory drive.
import {execFileSync, fork} from 'node:child_process';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';

const extract=String.raw`import zipfile,json,base64,struct
z=zipfile.ZipFile('context/programs-msx-basic/plattysoft-msx.zip')
b=z.read('MSX-develop/raftoid/output/raftoid.dsk')
s=struct.unpack_from('<H',b,11)[0]; spc=b[13]; r=struct.unpack_from('<H',b,14)[0]; nf=b[16]; nr=struct.unpack_from('<H',b,17)[0]; fs=struct.unpack_from('<H',b,22)[0]
root=(r+nf*fs)*s; start=(r+nf*fs+(nr*32+s-1)//s)*s; fat=b[r*s:(r+fs)*s]; files=[]
for i in range(nr):
 e=b[root+i*32:root+i*32+32]
 if not e[0]: break
 if e[0]==229 or e[11]&24: continue
 name=e[:8].decode('ascii','replace').strip()+'.'+e[8:11].decode('ascii','replace').strip()
 size=struct.unpack_from('<I',e,28)[0]; cl=struct.unpack_from('<H',e,26)[0]; data=bytearray(); seen=set()
 while 2<=cl<4088 and len(data)<size:
  if cl in seen: raise ValueError('FAT loop')
  seen.add(cl); pos=start+(cl-2)*spc*s; data+=b[pos:pos+spc*s]
  p=cl+cl//2; val=fat[p]|fat[p+1]<<8; cl=(val>>4 if cl&1 else val&4095)
 if len(data)<size: raise ValueError('truncated FAT chain')
 files.append({'name':name,'bytes':base64.b64encode(data[:size]).decode()})
print(json.dumps(files))`;
const resources=JSON.parse(execFileSync('python3',['-c',extract],{encoding:'utf8'}));
const name=(process.argv[2]??'EDITOR.BAS').toUpperCase();
if(!['EDITOR.BAS','RAFTOID.BAS'].includes(name)) throw new Error('Choose EDITOR.BAS or RAFTOID.BAS');
const entry=resources.find(file=>file.name===name);
if(!entry || !resources.some(file=>file.name==='RAFTOID.BLD')) throw new Error('Required image entries missing');
const raw=Buffer.from(entry.bytes,'base64');
const source=decodeTokenizedProgram(raw).source;
const worker=process.argv.includes('--time-diagnostic')?'application-basic-raftoid-time-worker.mjs':'application-basic-raftoid-image-worker.mjs';
const child=fork(`tests/experiments/${worker}`,['--worker'],{stdio:['ignore','ignore','inherit','ipc']});
const timer=setTimeout(()=>{console.log(JSON.stringify({name,status:'timeout_wall'}));child.kill('SIGKILL');},process.argv.includes('--time-diagnostic') ? 8000 : 3000);
child.once('message',result=>{clearTimeout(timer);console.log(JSON.stringify({name,source:'raftoid/output/raftoid.dsk',resource:'RAFTOID.BLD',resourceBytes:14,virtualFrameEvery:300,emptyInkey:true,right:process.argv.includes('--right'),...result},null,2));child.kill('SIGKILL');});
child.send({bytes:Buffer.from(source,'latin1').toString('base64'),resources,limit:process.argv.includes('--time-diagnostic') ? 90000 : 30000,virtualFrameEvery:300,pressAfter:process.argv.includes('--right') ? 300 : -1});
