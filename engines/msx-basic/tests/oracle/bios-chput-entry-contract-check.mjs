import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');for(const [lo,hi] of [[0x00a2,0x00a4],[0x08bc,0x08c3]])for(let p=lo;p<=hi;p++)if(bus.read(p)!==expected[p])throw Error(`ROM mismatch ${p.toString(16)}`);const rows=[];
 for(const entry of [0x00a2,0x08bc])for(const sp of [0xf000,0xf900,0xfda7])for(const a of [0,0x55,0xff])for(const f of [0,1,0x44,0xff]){const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=${entry};SP=${sp};HL=0x1234;B=0x56;C=0x78;DE=0xe200;A=${a};F=${f};IFF1=0;INT=1;ackINT=false;T=-1`);let n=0;while(!(cpu.eval('PC')===0xfda4&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('timeout');rows.push({entry,sp,a,f,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}})}return rows;},{expected:Array.from(rom)});
 for(const row of rows){let sp=row.sp;const expected=Uint8Array.from(row.before);for(const word of [0x1234,0xe200,0x5678,(row.a<<8)|row.f,0x08c3]){expected[(--sp&65535)-0xc000]=word>>>8;expected[(--sp&65535)-0xc000]=word&255;}assert.deepEqual(row.regs,{pc:0xfda4,sp,hl:0x1234,de:0xe200,bc:0x5678,a:row.a,f:row.f,iff1:false});assert.deepEqual(Uint8Array.from(row.after),expected,`entry ${row.entry.toString(16)} sp ${row.sp.toString(16)}`);}
 console.log(`PAL BIOS CHPUT $00A2/$08BC → H.CHPU $FDA4: ${rows.length} ROM contract cases matched, CPU and 16 KiB RAM; hook and display remain unexecuted`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
