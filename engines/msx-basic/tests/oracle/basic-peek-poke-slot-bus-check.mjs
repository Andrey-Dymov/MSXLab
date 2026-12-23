import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const implementation=await readFile(new URL('../../src/rom/basic-peek-poke.mjs',import.meta.url));
const html='<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else if(req.url==='/peek-poke.mjs'){res.setHeader('content-type','text/javascript');res.end(implementation);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
 const execute=async(fixture,translated)=>{
  const page=await browser.newPage();
  try {
   await page.goto(`http://127.0.0.1:${server.address().port}/`);
   await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
   return await page.evaluate(async({fixture,translated,romBytes})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x541c;i<=0x5438;i++)if(bus.read(i)!==romBytes[i-0x541c])throw new Error('Different mapped PEEK/POKE ROM');
    const sp=0xe100;bus.write(sp,fixture.address&255);bus.write(sp+1,fixture.address>>8);bus.write(sp+2,0x23);bus.write(sp+3,0xc1);bus.write(0xe200,0x6a);
    const value=fixture.dynamicValue ? ((~bus.read(0xffff))&255)^0x10 : fixture.value;
    const before=Array.from({length:65536},(_,i)=>bus.read(i));
    let state={pc:fixture.entry,a:value,f:fixture.flags,bc:0x1234,de:0x5678,hl:fixture.address,sp};
    if(translated){const {stepBasicPeekPoke}=await import('/peek-poke.mjs');state=stepBasicPeekPoke({read:a=>bus.read(a),write:(a,v)=>bus.write(a,v)},state);}
    else{cpu.reset();cpu.eval(`PC=${fixture.entry}; SP=${sp}; HL=${fixture.address}; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${value}; F=${fixture.flags}; IFF1=0; ackINT=false; T=-1;`);
     const stop=fixture.entry===0x541f?0x4fcf:0xc123;let cycles=0;while(!(cpu.eval('PC')===stop&&cpu.eval('T')<=0)&&cycles++<10000)cpu.busClockPulsesZ80(1);if(cycles>=10000)throw new Error(`Routine timeout PC=${cpu.eval('PC').toString(16)}`);
     state={pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')};if(cpu.eval('IX')!==0x9abc||cpu.eval('IY')!==0xdef0)throw new Error('IX/IY changed');
    }
    return {before,after:Array.from({length:65536},(_,i)=>bus.read(i)),state};
   },{fixture,translated,romBytes:Array.from(rom.subarray(0x541c,0x5439))});
  }finally{await page.close();}
 };
 const fixtures=[
  ...[0x1000,0x541c,0xe200,0xffff].map(address=>({entry:0x541f,address,value:0x55,flags:0xa5})),
  ...[0x1000,0x541c,0xe200].map(address=>({entry:0x542c,address,value:0x35,flags:0x55})),
  {entry:0x542c,address:0xffff,value:0,flags:0xff,dynamicValue:true},
 ];
 for(const fixture of fixtures){const original=await execute(fixture,false),js=await execute(fixture,true);assert.deepEqual(js.before,original.before,'Initial slot mappings differ');assert.deepEqual(js.state,original.state,`registers ${JSON.stringify(fixture)}`);assert.deepEqual(js.after,original.after,`mapped memory ${JSON.stringify(fixture)}`);}
 console.log(`ROM PEEK/POKE: ${fixtures.length} cases on separate WebMSX buses, ROM/RAM/$FFFF, full visible memory; expressions/interrupts outside`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
