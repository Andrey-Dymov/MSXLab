// Bounded smoke scan of the user's local MSX BASIC archives. Source files stay
// in the archives and are never copied to the report. This does not claim that
// a program which waits for input, times out or emits no error is compatible.
import { execFileSync, fork } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const self = fileURLToPath(import.meta.url);
if (process.argv[2] === '--worker') {
  process.on('message', async ({bytes, limit, resources, virtualFrameEvery, emptyInkey}) => {
    let machine, stage = 'decode', reported = null, outputBytes = 0, virtualStatements = 0, currentProgram = null, programChain = [], videoEvents=0, videoPairs=new Set(), videoPairs2=new Set(), positions0=new Set(),triggerSent=false,triggerReads=0,line90=0,seenS=new Set();
    const stop = reason => { throw Object.assign(new Error(reason), { corpusStop: reason }); };
    // Keep diagnostic output to command names only: never copy source code or
    // string literals from a third-party archive into the generated report.
    const knownCommands = new Set(('AUTO BASE BEEP BLOAD BSAVE CALL CIRCLE CLEAR CLOSE CLS CMD COLOR CONT COPY DATA DEF DEFDBL DEFINT DEFSNG DEFSTR DELETE DIM DRAW END EOF ERASE ERROR FIELD FILES FOR GET GOSUB GOTO IF INKEY INPUT INPUT# INSTR KEY KEYOFF KEYON KILL LET LINE LIST LLIST LOAD LOCATE LPRINT MAXFILES MERGE MID$ MOTOR NEW NEXT ON OPEN OUT PAINT PEEK PLAY POINT POKE POS PRESET PRINT PRINT# PSET PUT RANDOMIZE READ REM RENUM RESTORE RESUME RETURN RUN SAVE SCREEN SET SOUND SPACE$ SPRITE STICK STOP STRIG STRING$ SWAP TIME TROFF TRON TURBO USR VDP VPEEK VPOKE WAIT WIDTH').split(' '));
    const diagnostic = () => {
      const state=machine?.state, mem=state?.MEM, statement=state?.msxStatement;
      if (!mem || !statement) return {};
      const start=(statement.ptr+1)&65535, error=state.B.TXTPTR&65535;
      const words=new Map((machine.services?.BASIC_WORDS??[]).map(({word,token})=>[token,String(word).trim().toUpperCase()]));
      const tokens=[]; let quoted=false;
      for (let p=start, n=0; n<512; p=(p+1)&65535,n++) {
        const c=mem[p]; if(c===0)break;
        if(c===34){quoted=!quoted;continue;} if(quoted)continue;
        if(c===58)break;
        // Unsupported BLOAD/BSAVE may tokenize as ASCII B + LOAD/SAVE token.
        const nextWord=words.get(mem[(p+1)&65535]);
        if((c===66||c===98) && (nextWord==='LOAD'||nextWord==='SAVE')) {tokens.push({name:`B${nextWord}`,at:p});p=(p+1)&65535;n++;continue;}
        if(c>=128){const name=words.get(c);if(name&&knownCommands.has(name))tokens.push({name,at:p});continue;}
        if((c>=65&&c<=90)||(c>=97&&c<=122)||c===95){let name='';const pos=p;
          while(name.length<32){const ch=mem[p];if(!((ch>=65&&ch<=90)||(ch>=97&&ch<=122)||ch===36||ch===35||ch===95))break;name+=String.fromCharCode(ch).toUpperCase();p=(p+1)&65535;n++;}
          p=(p-1)&65535;n--; if(knownCommands.has(name))tokens.push({name,at:pos});
        }
      }
      if(!tokens.length)return {statement:'UNKNOWN', location:'statement'};
      const offset=pos=>(pos-start+65536)&65535, fault=offset(error);
      const at=tokens.filter(t=>offset(t.at)<=fault).at(-1);
      return {statement:tokens[0].name, nearError:at?.name??null, location:'statement',
        // Candidate, not a proof: syntax errors may arise in an argument.
        suspected:at?.name??tokens[0].name};
    };
    try {
      const {decodeBasicText} = await import('../../src/experiments/application-basic/runtime.mjs');
      const {createMachine} = await import('../../src/experiments/application-basic/port6502/machine.mjs');
      const raw=Uint8Array.from(Buffer.from(bytes, 'base64'));
      if (raw[0]===0xfe) { process.send({status:'binary_image',stage,marker:raw[0]}); return; }
      if (raw[0]!==0xff && raw.includes(0)) { process.send({status:'binary_other',stage}); return; }
      const source = decodeBasicText(raw);
      const numbered = source.split(/\r\n|\n|\r/).filter(line => /^\s*\d+\s*\S/.test(line));
      if (!numbered.length) { process.send({status:'not_numbered', stage, lines:0}); return; }
      stage = 'load';
      // Isolated per-program drive; nearby archive resources are read-only
      // inputs, while writes stay in this subprocess and never touch files.
      const mounted=resources!==undefined, disk=new Map((resources??[]).map(item=>[item.name.toUpperCase(),Buffer.from(item.bytes,'base64').toString('latin1')]));
      const diskKey=name=>String(name).trim().replace(/^A:/i,'').toUpperCase();
      const getFile=name=>disk.get(diskKey(name))??null;
      machine = createMachine({dialect:'msx', reportError(info) { reported ??= { ...info, stage, diagnostic:diagnostic(), currentProgram, programChain: [...programChain] }; },
        readChar() { stop('input'); }, readLine() { stop('input'); },
        readTrigger(index) {triggerReads++;if(index===1&&emptyInkey&&!triggerSent&&machine?.state?.msxStatement?.line===90){triggerSent=true;return true;}return false;},
        videoChanged(video) {videoEvents++;videoPairs.add(video.read(((video.register(5)&127)*128+2)&0x3fff));videoPairs2.add(video.read(((video.register(5)&127)*128+10)&0x3fff));positions0.add(video.read(((video.register(5)&127)*128+1)&0x3fff));},
        openChannel(name,mode) {
          if(!mounted)return null;
          const key=diskKey(name);let data=getFile(name),position=0;
          if((mode==='rb'||mode==='ab')&&data===null)return null;
          if(mode==='wb')data='';if(mode==='ab')position=data.length;
          if(!['rb','wb','ab'].includes(mode))return null;
          return {read(){return position<data.length?data.charCodeAt(position++):-1;},
            write(byte){data+=String.fromCharCode(byte&255);disk.set(key,data);return true;},close(){}};
        }, readFile:getFile,
        writeFile(name,data) {if(!mounted)stop('file_write');disk.set(diskKey(name),String(data));return true;}, writeChar() { if (++outputBytes > 100000) stop('output_limit'); },
        writePrinter() { if (++outputBytes > 100000) stop('output_limit'); },
        printScreen() { stop('print_screen'); }, pollEvents() {
          if(machine?.state?.msxStatement?.line===90)line90++;
          {const p=machine?.services?.expr_variable_by_name?.(83,0,false)||machine?.services?.expr_variable_by_name?.(211,0,false);if(p)seenS.add(new DataView(machine.state.MEM.buffer,machine.state.MEM.byteOffset,machine.state.MEM.byteLength).getFloat64(p,true));}
          if (virtualFrameEvery && machine && ++virtualStatements % virtualFrameEvery === 0) {
            machine.state.msxTime?.advance(1); machine.state.msxInterval?.advance(1);
          }
          return [];
        }});
      // Stop before any sound or music is constructed, even if a program
      // contains a PLAY statement in an otherwise unrelated execution path.
      // Track filename transitions without attributing BLOAD/data reads to RUN.
      const loadBasic=machine.services.LOADBAS;
      machine.services.LOADBAS = path => {
        const previous=currentProgram; currentProgram=String(path); programChain.push(currentProgram);
        const loaded=loadBasic(path);
        if(!loaded) { currentProgram=previous;programChain.pop(); }
        return loaded;
      };
      // INKEY$ polls without blocking; INPUT and other keyboard reads still stop.
      if(emptyInkey) machine.services.io_read_key = () => -1;
      machine.services.MSX_STATEMENTS[0xcc] = () => stop('sound');
      machine.services.MSX_STATEMENTS[0xe9] = () => stop('sound');
      machine.services.MSX_STATEMENTS[0xea] = () => stop('music');
      machine.initialize(); machine.clearOutput(); machine.loadText(source);
      if (reported) { process.send({status:'basic_error', ...reported, lines:numbered.length}); return; }
      stage = 'run'; machine.run({maxStatements:limit});
      if (reported) process.send({status:'basic_error', ...reported, lines:numbered.length});
      else process.send({status:'finished', stage, lines:numbered.length, outputBytes, currentProgram, programChain});
    } catch (error) {
      const line = machine?.state?.msxStatement?.line ?? machine?.state?.B?.CURLIN;
      const detail = error instanceof Error ? error.message : String(error);
      const status = error?.corpusStop ?? (/statement limit/i.test(detail) ? 'statement_limit' : /expected a numbered BASIC line/i.test(detail) ? 'not_numbered_source' : /exceeds \d+ bytes/i.test(detail) ? 'line_too_long' : /неподдерживаемые управляющие байты/i.test(detail) ? 'unsupported_control_byte' : /отсутствует в кодировке/i.test(detail) ? 'unsupported_text_character' : /бинарн/i.test(detail) ? 'binary_other' : 'exception');
      process.send({status, stage, line: Number.isInteger(line) && line < 65535 ? line : null, detail:detail.slice(0,200), diagnostic:diagnostic(), currentProgram, programChain, videoEvents,triggerSent,triggerReads,line90,seenS:[...seenS], sValue:(()=>{const p=machine?.services?.expr_variable_by_name?.(83,0,false)||machine?.services?.expr_variable_by_name?.(211,0,false);return p?new DataView(machine.state.MEM.buffer,machine.state.MEM.byteOffset,machine.state.MEM.byteLength).getFloat64(p,true):null;})(), distinctSpritePatterns:[...videoPairs].sort((a,b)=>a-b),distinctSprite2Patterns:[...videoPairs2].sort((a,b)=>a-b),distinctSprite0X:[...positions0].sort((a,b)=>a-b)});
    }
  });
} else {
  const args=process.argv.slice(2), get=(name, fallback)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1];};
  const timeout=Number(get('--timeout-ms', '1000')), workers=Number(get('--workers', '4')), limit=Number(get('--statements', '30000')), mountResources=args.includes('--resources');
  const virtualFrameEvery=args.includes('--virtual-time') ? Number(get('--virtual-frame-statements','300')) : 0;
  const emptyInkey=args.includes('--press');
  if (!Number.isSafeInteger(virtualFrameEvery) || virtualFrameEvery<0 || (args.includes('--virtual-time') && !virtualFrameEvery)) throw Error('Invalid virtual frame interval');
  const target=get('--output', 'docs/research/application-basic-corpus-results.json');
  if (!Number.isInteger(timeout)||timeout<100||!Number.isInteger(workers)||workers<1||workers>16||!Number.isInteger(limit)||limit<1) throw Error('Invalid timeout, workers or statement limit');
  // Read ZIP members in memory only. No path from an archive is extracted.
  const enumerate=String.raw`import base64,hashlib,io,json,sys,zipfile
from pathlib import Path
mount='--resources' in sys.argv
def scan(z,label,depth=0):
 files=[i for i in z.infolist() if not i.is_dir()]
 bydir={}
 if mount:
  for i in files:
   suffix=Path(i.filename).suffix.lower()
   if i.file_size<=1048576 and (suffix in ('.bas','.asc','.bad','.bin','.scr','.dat','.txt','.csv','.spr','.chr','.pat','.pal') or (len(suffix)==4 and suffix.startswith('.sc'))):
    bydir.setdefault(str(Path(i.filename).parent),[]).append(i)
 for i in z.infolist():
  if i.is_dir(): continue
  suffix=Path(i.filename).suffix.lower()
  if suffix in ('.bas','.asc','.bad'):
   if i.file_size>1048576:
    print(json.dumps({'archive':label,'name':i.filename,'oversize':i.file_size}),flush=True);continue
   b=z.read(i);entry={'archive':label,'name':i.filename,'bytes':base64.b64encode(b).decode(),'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)}
   if mount:
    resources=[];seen=set()
    folder=Path(i.filename).parent
    # Project archives frequently keep binary assets in a neighbouring res/.
    # Prefer files beside the BASIC source, then the nearest resource folder.
    locations=[folder,folder/'res',folder.parent/'res',folder.parent.parent/'res']
    for location in locations:
     for r in bydir.get(str(location),[]):
      key=Path(r.filename).name.upper()
      if key in seen:continue
      seen.add(key);resources.append({'name':key,'bytes':base64.b64encode(z.read(r)).decode()})
    entry['resources']=resources
   print(json.dumps(entry),flush=True)
  elif suffix=='.zip' and depth<2 and i.file_size<=8388608:
   try:
    with zipfile.ZipFile(io.BytesIO(z.read(i))) as nested: scan(nested,label+'!'+i.filename,depth+1)
   except (zipfile.BadZipFile,RuntimeError): pass
for path in sorted(Path('context/programs-msx-basic').glob('*.zip')):
 with zipfile.ZipFile(path) as z: scan(z,path.name)`;
  const source=execFileSync('python3',['-c',enumerate,...(mountResources?['--resources']:[])],{encoding:'utf8',maxBuffer:128*1024*1024});
  const entries=source.trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)).filter(entry=>['MSX-develop/oldies/LOGIC.BAS'].includes(entry.name));
  const results=new Array(entries.length); let next=0, finished=0;
  async function one(i) {
    const {bytes,resources,...meta}=entries[i];
    if(resources)meta.mountedResources=resources.length;
    if (!bytes) return {...meta,status:'oversize'};
    return await new Promise(resolveResult=>{
      const child=fork(self,['--worker'],{stdio:['ignore','ignore','ignore','ipc'],execArgv:[]});
      let done=false;const finish=result=>{if(done)return;done=true;clearTimeout(timer);child.kill('SIGKILL');resolveResult({...meta,...result});};
      const timer=setTimeout(()=>finish({status:'timeout_wall',detail:'Прервано по пределу времени процесса'}),timeout);
      child.once('message',msg=>finish(msg));child.once('error',error=>finish({status:'worker_error',detail:error.message}));
      child.once('exit',(code,signal)=>finish({status:'worker_exit',detail:`${code ?? ''} ${signal ?? ''}`.trim()}));
      child.send({bytes,limit,resources,virtualFrameEvery,emptyInkey},error=>{if(error)finish({status:'worker_error',detail:error.message});});
    });
  }
  const pool=Array.from({length:Math.min(workers,entries.length)},async()=>{while(next<entries.length){const i=next++;results[i]=await one(i);finished++;if(finished%20===0||finished===entries.length)console.error(`Проверено ${finished}/${entries.length}`);}});
  await Promise.all(pool);
  const counts={}, errors={}, uniqueHashes=new Set(), statusHashes=new Map(), priority=new Map(), detailHashes=new Map();
  for(const r of results){
    counts[r.status]=(counts[r.status]??0)+1;
    if(r.status==='basic_error'){const key=`${r.stage}:${r.code}`;errors[key]=(errors[key]??0)+1;}
    if(!r.sha256)continue;
    uniqueHashes.add(r.sha256);
    if(!statusHashes.has(r.status))statusHashes.set(r.status,new Set());
    statusHashes.get(r.status).add(r.sha256);
    if(r.status==='basic_error'){
      if(r.kind){if(!detailHashes.has(r.kind))detailHashes.set(r.kind,new Set());detailHashes.get(r.kind).add(r.sha256);}
      const key=r.diagnostic?.suspected??'UNKNOWN';
      if(!priority.has(key))priority.set(key,{candidate:key,hashes:new Set(),codeHashes:new Map()});
      const item=priority.get(key);item.hashes.add(r.sha256);
      if(!item.codeHashes.has(r.code))item.codeHashes.set(r.code,new Set());
      item.codeHashes.get(r.code).add(r.sha256);
    }
  }
  const uniqueCounts=Object.fromEntries([...statusHashes].map(([key,hashes])=>[key,hashes.size]));
  const errorKinds=Object.fromEntries([...detailHashes].map(([kind,hashes])=>[kind,hashes.size]));
  const rankedCandidates=[...priority.values()].map(item=>({candidate:item.candidate,uniquePrograms:item.hashes.size,errorCodes:Object.fromEntries([...item.codeHashes].map(([code,hashes])=>[code,hashes.size]))})).sort((a,b)=>b.uniquePrograms-a.uniquePrograms || a.candidate.localeCompare(b.candidate));
  const report={generatedAt:new Date().toISOString(),settings:{timeoutMs:timeout,workers,statementLimit:limit,mountResources,virtualFrameEvery,emptyInkey},total:entries.length,uniquePrograms:uniqueHashes.size,counts,uniqueCounts,errors,errorKinds,rankedCandidates,diagnosticNote:'Кандидат определяется по позиции ошибки в распознанном операторе; это подсказка, а не доказанная причина. Считаются разные SHA-256 исходники; таймаут и токенизированные файлы отдельно. При --empty-inkey функция INKEY$ получает отсутствие клавиши; INPUT по-прежнему останавливает прогон. При --virtual-time один виртуальный кадр на заданное число операторов; это не измерение скорости или реального времени. При --resources файлы рядом с исходником и в соседних res доступны только во временном диске процесса.',results};
  await writeFile(resolve(target),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({total:report.total,uniquePrograms:report.uniquePrograms,counts,uniqueCounts,errors,errorKinds,rankedCandidates,report:resolve(target)},null,2));
}
