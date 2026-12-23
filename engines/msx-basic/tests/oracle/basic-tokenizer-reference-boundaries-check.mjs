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
    const samples=["DATA \"A:B\",PRINT:PRINT \"X\"", "DATA PRINT,REM:GOTO 10", "REM : PRINT 1", "PRINT \"REM:DATA\"", "DATA \"A\"\"B\",2:PRINT 1", "DATA \"UNCLOSED:PRINT 1", "PRINT \"A:REM", "?\"ABC\"", "DATA 1:?2", "DATA 1'comment:PRINT 1", "REMPRINT:GOTO 10", "PRINTA", "PRINTTAB(2)", "PRINT \"A\":REM DATA:PRINT 1", "DATA 1::PRINT 2", "DATA 1:DATA 2:PRINT 3", "DATA \"A:B\":REM HI", "DATA ,,,", "DATA \"A,B\", \"C:D\"", "DATA 123E+5, &HFF:PRINT 1", "DATA REM:REM PRINT", "REM \"", "PRINT \"A\"\"B\"", "PRINT \"A\" : PRINT \"B\"", "?", "PRINT?2", "A=THEN", "PRINT$", "PRINT#1,\"X\"", "DATA 1,'TEST:PRINT 2", "DATA 1,\"TEST", "PRINT\t1", "FOR I=1 TO 10:PRINT I:NEXT I", "IF A THEN 100 ELSE 200", "ON A GOTO 10,20,30", "PRINT 00001", "A%=123", "REM 1\u0000PRINT", "DATA A\u0080B"].map(t=>Array.from(t,c=>c.charCodeAt(0)));
    for (const input of samples) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xff48,0xc9);bus.write(0xff34,0xc9);bus.write(0xff20,0xc9);bus.write(0xff25,0xc9);bus.write(0xff2a,0xc9);bus.write(0xff2f,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);bus.write(0xe100+input.length,0);
      bus.write(0xf665,0xa5);bus.write(0xf664,0x5a);for(let i=0;i<32;i++)bus.write(0xf41f+i,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x42b2; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!([sentinel,0x33ce,0x33d1,0x3377,0x334f,0x3362,0x3370,0x3371,0x3322,0x2e86,0x3347,0x2fa2,0x4067,0x406f].includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({input,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=tokenizeBasicLiteralFlow(memory,{pc:0x42b2,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    assert.equal(row.pc,0xc123,`Incomplete tokenizer path for ${row.input}`);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`input ${row.input}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM tokenizer DATA/REM/quote boundary cases: ${rows.length} cases matched, registers and 16 KiB RAM; default H_CRUN; all cases returned; default hooks`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
