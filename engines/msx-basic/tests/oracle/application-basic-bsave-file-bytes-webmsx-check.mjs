// Isolated synthetic Disk BASIC BLOAD probe. No user disk or emulator is touched.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 await page.waitForTimeout(5000);
 const setup=await page.evaluate(({expected})=>{
  const m=WMSX.room.machine,bios=m.eval('bios');
  // Disk BASIC may temporarily select its slot in the CPU address space; read
  // the actual BIOS slot, not the current CPU mapping, for the full check.
  for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return {error:'ROM mismatch',address:i};
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return {error:'Disk BASIC interface not connected'};
  const files=[{name:'GOOD.SC2',content:Uint8Array.of(0xfe,0,1,2,1,0,0,0xa1,0xb2,0xc3)},
   {name:'SHORT.SC2',content:Uint8Array.of(0xfe,0,1,2,1,0,0,0xa1)},
   {name:'BAD.SC2',content:Uint8Array.of(0xfd,0,1,2,1,0,0,0xa1,0xb2,0xc3)}];
  const inserted=socket.getDrive().loadAsDiskFromFiles(0,'Probe',files,false);
  m.eval('bios').getKeyboardExtension().typeString('\r\r');return {ok:!!inserted};
 },{expected:[...rom]});
 assert.equal(setup.ok,true,JSON.stringify(setup));await page.waitForTimeout(2500);
 const lines=[
  '10 POKE &HC300,11:POKE &HC301,22:POKE &HC302,33',
  '20 BSAVE "DFLT.BIN",&HC300,&HC302',
  '30 BSAVE "EXEC.BIN",&HC300,&HC302,&HC301',
  '40 POKE &HC100,1:END'];
 const program=`NEW\r${lines.join('\r')}\rRUN\r`;
 await page.evaluate(({program})=>{const m=WMSX.room.machine,bus=m.eval('bus');bus.write(0xc100,0);bus.write(0xc101,0);m.eval('bios').getKeyboardExtension().typeString(program);},{program});
 await page.waitForTimeout(5000);
 for(let i=0;i<120;i++){await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();});if(await page.evaluate(()=>WMSX.room.machine.eval('bus').read(0xc100)))break;}
 const row=await page.evaluate(()=>{
  const m=WMSX.room.machine,bus=m.eval('bus'),drive=m.getDiskDriveSocket().getDrive();
  const read=offset=>{const n=drive.readByte(0,offset);if(n==null)throw Error(`disk read ${offset}`);return n;};
  const word=offset=>read(offset)|(read(offset+1)<<8);
  const bytesPerSector=word(11),clusterSectors=read(13),reserved=word(14),fats=read(16),entries=word(17),fatSectors=word(22);
  if(bytesPerSector<128||!clusterSectors||!fats||!fatSectors||!entries)throw Error('unsupported disk BPB');
  const rootSector=reserved+fats*fatSectors,rootBytes=entries*32,dataSector=rootSector+Math.ceil(rootBytes/bytesPerSector);
  function file(name){
   const target=name.padEnd(8,' ')+ 'BIN';let pos=-1;
   for(let i=0;i<entries;i++){
    const p=rootSector*bytesPerSector+i*32;if(read(p)===0)break;
    if(read(p)===0xe5 || (read(p+11)&0x18))continue;
    let actual='';for(let j=0;j<11;j++)actual+=String.fromCharCode(read(p+j));
    if(actual===target){pos=p;break;}
   }
   if(pos<0)throw Error(`${name}.BIN missing from isolated disk`);
   const cluster=word(pos+26),size=(read(pos+28)|read(pos+29)<<8|read(pos+30)<<16|read(pos+31)<<24)>>>0;
   if(cluster<2 || size>clusterSectors*bytesPerSector)throw Error(`unsupported file layout ${name}`);
   const first=(dataSector+(cluster-2)*clusterSectors)*bytesPerSector;
   return Array.from({length:size},(_,i)=>read(first+i));
  }
  return {done:bus.read(0xc100),line:bus.read(0xf41c)|(bus.read(0xf41d)<<8),files:[file('DFLT'),file('EXEC')]};
 });
 assert.equal(row.done,1,`PAL BSAVE did not complete: ${JSON.stringify(row)}`);
 const disk=createBrowserFiles({getItem(){throw Error('in-memory only');}});
 const app=createMachine({...disk,dialect:'msx'});app.initialize();app.loadText(lines.join('\n'));app.run({maxStatements:1000});
 const actual=['DFLT.BIN','EXEC.BIN'].map(name=>Array.from(disk.exportFile(name)??[]));
 console.log(JSON.stringify({reference:row.files,actual}));assert.deepEqual(actual,row.files,'BSAVE file bytes differ');

} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
