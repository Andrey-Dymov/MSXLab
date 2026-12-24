// Isolated reference: MSX1 PAL BIOS CHGMOD and WRTVRM; no user session is touched.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key]) throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus'),vdp=m.eval('vdp');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const call=(pc,a,hl=0)=>{bus.write(0xf000,0x23);bus.write(0xf001,0xc1);cpu.reset();cpu.eval(`PC=${pc}; SP=0xf000; A=${a}; HL=${hl}; F=0; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&n++<10000000)cpu.busClockPulsesZ80(1);if(n>=10000000)throw Error('BIOS call timeout');};return [0,1].map(mode=>{call(0x5f,mode);let reg=vdp.eval('register'),ram=vdp.eval('vram'),base=(reg[2]&15)*0x400,prev=ram[base+41];call(0x4d,65,base+41);return {mode,r2:reg[2],r4:reg[4],nameBase:base,patternBase:(reg[4]&7)*0x800,previous:prev,value:ram[base+41]};});},{expected:[...rom]});
for(const r of rows){assert.equal(r.nameBase,r.mode===0?0:0x1800);assert.equal(r.value,65);}console.log(JSON.stringify(rows));
for(const [mode,width] of [[0,32],[1,20]]){
await page.reload();await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
const injected=await page.evaluate(({expected,mode,width})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');m.eval('bios').getKeyboardExtension().typeString(`NEW\r10 SCREEN ${mode}:WIDTH ${width}:CLS:LOCATE 0,1:PRINT "A";:GOTO 20\r20 GOTO 20\rRUN\r`);return true;},{expected:[...rom],mode,width});assert.ok(injected);
let observed;
for(let step=0;step<300;step++){observed=await page.evaluate(()=>{const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();let v=m.eval('vdp'),r=v.eval('register'),ram=v.eval('vram'),base=(r[2]&15)*1024;const bus=m.eval('bus'),word=a=>bus.read(a)|(bus.read(a+1)<<8);return {r2:r[2],base,mode:bus.read(0xfcaf),line:word(0xf41c),screen:Array.from(ram.slice(base,base+120))};});if(observed.mode===mode&&observed.line===20)break;}
const positions=observed.screen.flatMap((v,i)=>v===65?[i]:[]);console.log(`SCREEN ${mode} WIDTH ${width} LOCATE 0,1`,JSON.stringify({mode:observed.mode,line:observed.line,base:observed.base,positions}));assert.equal(observed.mode,mode);assert.equal(observed.line,20, 'BASIC program did not reach line 20');if(mode===0)assert.deepEqual(positions,[44]);else assert.ok(positions.length, 'A not found');
}
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
