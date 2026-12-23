import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { createBasicSlotEnvironment } from '../../src/core/basic-slot-environment.mjs';
import { stepBasicMusicDispatch } from '../../src/rom/basic-music-dispatch.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res) => { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html); });
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, {timeout:30000});
  const rows = await page.evaluate(({expected}) => {
    const machine=WMSX.room.machine; machine.userPause(true,false);
    const cpu=machine.eval('cpu'), bus=machine.eval('bus');
    for (const [first,last] of [[0x569f,0x56e7],[0x5d83,0x5db0]]) for(let a=first;a<=last;a++) if(bus.read(a)!==expected[a]) throw new Error(`Different ROM at ${a.toString(16)}`);
    const commands='UDLRMEFGHABNXCS?'; const targets=[0x5db1,0x5db4,0x5db9,0x5dbc,0x5dd8,0x5dca,0x5dc6,0x5dd1,0x5dc3,0x5e4e,0x5e46,0x5e42,0x5782,0x5e87,0x5e59];
    const cases=[];
    for(const flags of [0,0xff]) {
      for(let index=0;index<commands.length;index++) cases.push({phase:'search',index,flags});
      for(let index=0;index<targets.length;index++) cases.push({phase:'target',index,flags});
    }
    const results=[];
    for(const c of cases){
      const stack=0xf000, pc=c.phase==='search'?0x56ac:0x56e2, hl=0x5d83+(c.phase==='target'?3*c.index:0), bc=c.phase==='search'?0x1200|((commands.charCodeAt(c.index)*2)&255):0x1234;
      bus.write(stack,0x23);bus.write(stack+1,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${pc}; SP=${stack}; HL=${hl}; B=${bc>>>8}; C=${bc&255}; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${c.flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=c.phase==='search'?[0x56ee,0x475a,...targets]:[targets[c.index]];
      let cycles=0;while(!(cycles>0&&stops.includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`DRAW ${c.phase} ${c.index} timeout`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([0xc000+i,value]);}
      results.push({...c,bc,hl,before,changes,actual:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY')}});
    }
    return results;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const romSlot = new Memory(), ram = new Memory(); romSlot.buffer(0,0x8000).set(rom); romSlot.buffer(0x5d83,46).fill(0);ram.buffer(0xc000,0x4000).set(row.before);
    const memory=createBasicSlotEnvironment({slots:[romSlot,ram,null,null],basicRomSlot:0,selection:0x40}).memory;
    let state={pc:row.phase==='search'?0x56ac:0x56e2,a:0x55,f:row.flags,bc:row.bc,hl:row.hl,de:0xe200,sp:0xf000,ix:0x9abc,iy:0xdef0};
    for(let i=0;i<17;i++){state=stepBasicMusicDispatch(memory,state);if(row.phase==='target'||state.pc!==0x56ac)break;}
    assert.deepEqual(state,row.actual,`${row.phase} ${row.index} flags ${row.flags}`);
    const expected=Uint8Array.from(row.before);for(const [address,value] of row.changes)expected[address-0xc000]=value;
    assert.deepEqual(ram.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`DRAW table: ${rows.length} lookup/target cases compared with WebMSX; JS table in selected ROM slot; handlers and graphics not executed`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
