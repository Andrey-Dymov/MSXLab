// Isolated synthetic Disk BASIC BLOAD probe. No user disk or emulator is touched.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 await page.waitForTimeout(5000);
 const setup=await page.evaluate(({expected})=>{
  const m=WMSX.room.machine,bios=m.eval('bios');for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return false;
  const files=[{name:'LINES.DAT',content:Uint8Array.of(65,26,67,68,69)},{name:'LAST.DAT',content:Uint8Array.of(65,26)},{name:'PLAIN.DAT',content:Uint8Array.of(65,67)}];
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return false;
  const ok=socket.getDrive().loadAsDiskFromFiles(0,'Probe',files,false);bios.getKeyboardExtension().typeString('\r\r');return !!ok;
 },{expected:[...rom]});
 assert.equal(setup,true);await page.waitForTimeout(2500);

 await page.evaluate(()=>{const m=WMSX.room.machine,b=m.eval('bus');b.write(0xc100,0);b.write(0xc101,0);const program='NEW\r10 ON ERROR GOTO 100\r20 OPEN "LINES.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1\r30 OPEN "LAST.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1\r40 OPEN "PLAIN.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1\r50 POKE &HC100,1:END\r100 POKE &HC101,ERR:POKE &HC100,2:END\rRUN\r';m.eval('bios').getKeyboardExtension().typeString(program);});
 let status=0;for(let i=0;i<120;i++){status=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();return m.eval('bus').read(0xc100);});if(status)break;}
 assert.equal(status,1,'PAL APPEND did not complete');
 const result=await page.evaluate(()=>{const drive=WMSX.room.machine.getDiskDriveSocket().getDrive(),read=n=>drive.readByte(0,n),word=n=>read(n)|(read(n+1)<<8);const bps=word(11),spc=read(13),reserved=word(14),fats=read(16),entries=word(17),spf=word(22),root=reserved+fats*spf,data=root+Math.ceil(entries*32/bps);function file(target){let entry=-1;for(let i=0;i<entries;i++){let p=root*bps+i*32,name='';if(read(p)===0)break;if(read(p)===0xe5||(read(p+11)&0x18))continue;for(let j=0;j<11;j++)name+=String.fromCharCode(read(p+j));if(name===target){entry=p;break;}}if(entry<0)throw Error('missing synthetic file');const cluster=word(entry+26),size=(read(entry+28)|read(entry+29)<<8|read(entry+30)<<16|read(entry+31)<<24)>>>0;if(cluster<2||size>spc*bps)throw Error('unexpected layout');const pos=(data+(cluster-2)*spc)*bps;return Array.from({length:size},(_,i)=>read(pos+i));}return [file('LINES   DAT'),file('LAST    DAT'),file('PLAIN   DAT')];});
 console.log(JSON.stringify({reference:result}));

} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
