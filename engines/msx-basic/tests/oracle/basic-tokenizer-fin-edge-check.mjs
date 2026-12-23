import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { tokenizeBasicLiteralFlow } from '../../src/rom/basic-tokenizer-literal-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');

const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const rows = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for(let address=0x42b2;address<=0x4325;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    // Includes fixed boundary cases and a deterministic sample of decimal literals.
    const samples=["PRINT -32768%", "PRINT -32769%", "PRINT 32767.999%", "PRINT 32768.0%", "PRINT 0.000001%", "PRINT 1.234567890123456789%", "PRINT 1E-99%", "PRINT 1E+99%", "PRINT 1.2#", "PRINT 1.2!", "PRINT 1E3#", "PRINT 1E3!", "PRINT 1D3", "PRINT 1E", "PRINT 1E+", "PRINT .", "PRINT 1..2", "PRINT 1.2.3", "PRINT 1E-128", "PRINT 1E+128", "PRINT 123456789012345678901234567890", "PRINT 0.00000000000001", "PRINT &HFFFF", "PRINT &O177777", "PRINT 80560!", "PRINT 6163987", "PRINT 216061765376279.1148801845", "PRINT 0007568307E45!", "PRINT 901630026", "PRINT 0.136782452222E97", "PRINT 645826596998764", "PRINT 3441316567D-18", "PRINT 64427476495.361097#", "PRINT 214920345#", "PRINT 88%", "PRINT 7425737234D-34!", "PRINT 811541437676.2753D5", "PRINT 4124037.18!", "PRINT 27458.878106E102%", "PRINT 6990.82092741568D-64", "PRINT 901628197417309", "PRINT 6830114822712.5738579464804437D49%", "PRINT 098.526453921604835D73!", "PRINT 2268904863212.796185", "PRINT 4881768835104.85914D107", "PRINT 9739771.90206367212776D13#", "PRINT 784372291060.243733527946709D+83", "PRINT 3060918617793.6756316E+14", "PRINT 540806.106893D-10!", "PRINT 27094766.223825250725347D+95!", "PRINT 522733!", "PRINT 6.3975499572198195", "PRINT 0596191664443247.618241966302E+69!", "PRINT 14680426314E101#", "PRINT 0E-96!", "PRINT 353279E0!", "PRINT 072.370832%", "PRINT 24645692D-66", "PRINT 0", "PRINT 5502142113166492D-84", "PRINT 2306654637E-73", "PRINT 0E-13", "PRINT 36070719.8558168233438428D+14#", "PRINT 4D+55!", "PRINT 3365438584.66589416985E81#", "PRINT 81445946918E78", "PRINT 91199071606.2E+106%", "PRINT 10E+1%", "PRINT 45", "PRINT 7190", "PRINT 74#", "PRINT 11949003122.61160877526670E+85!", "PRINT 71065.E-55", "PRINT 6E-85"].map(t=>Array.from(t,c=>c.charCodeAt(0)));
    for (const input of samples) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xff48,0xc9);bus.write(0xff34,0xc9);bus.write(0xff20,0xc9);bus.write(0xff25,0xc9);bus.write(0xff2a,0xc9);bus.write(0xff2f,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);bus.write(0xe100+input.length,0);
      bus.write(0xf665,0xa5);bus.write(0xf664,0x5a);for(let i=0;i<32;i++)bus.write(0xf41f+i,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x42b2; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(([sentinel,0x4067,0x406d,0x406f].includes(cpu.eval('PC'))) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({input,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const input=String.fromCharCode(...row.input);
    if(['PRINT -32768%','PRINT -32769%','PRINT 32768.0%','PRINT 1E-99%','PRINT 1E+99%'].includes(input))assert.equal(row.pc,0x4067,`expected ROM overflow for ${input}`);
    if(['PRINT 32767.999%','PRINT 0.000001%','PRINT 1.234567890123456789%'].includes(input))assert.equal(row.pc,0xc123,`expected ROM return for ${input}`);
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=tokenizeBasicLiteralFlow(memory,{pc:0x42b2,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    assert.ok([0xc123,0x4067,0x406d,0x406f].includes(row.pc),`Unexpected path for ${row.input}`);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`input ${row.input}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM tokenizer FIN boundary and deterministic numeric cases: ${rows.length} cases matched, registers and 16 KiB RAM; default H_CRUN; stops at caller or error boundary; default hooks`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
