import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

for(const name of ['MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const root=new URL('../../',import.meta.url);
const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    if(!/^\/src\/experiments\/application-basic\/[\w./-]+\.(?:html|css|mjs)$/.test(path) && !/^\/src\/core\/[\w.-]+\.mjs$/.test(path)) {res.writeHead(404).end();return;}
    const file=await readFile(new URL(`.${path}`,root));
    res.setHeader('content-type',path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':'text/html');res.end(file);
  } catch {res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/src/experiments/application-basic/index.html`);
  const screen1='10 SCREEN 1,2:COLOR 15,4,4:CLS\n'+
    '20 SPRITE$(0)=STRING$(32,255):PUT SPRITE 0,(10,20),6,0\n'+
    '30 GOTO 30';
  await page.locator('#program').fill(screen1);
  await page.locator('#run').click();
  await page.waitForFunction(()=>{
    const c=document.querySelector('#text-screen');
    if(c.width!==256 || c.height!==192)return false;
    const p=c.getContext('2d').getImageData(10,21,1,1).data;
    return p[0]===184 && p[1]===95 && p[2]===81;
  },null,{timeout:10000});
  const pixel=await page.locator('#text-screen').evaluate(c=>({
    sprite:[...c.getContext('2d').getImageData(10,21,1,1).data],
    background:[...c.getContext('2d').getImageData(50,21,1,1).data]
  }));
  assert.deepEqual(pixel.sprite,[184,95,81,255]);
  assert.deepEqual(pixel.background,[89,86,215,255]);
  await page.locator('#run').click();
  await page.waitForFunction(()=>document.querySelector('#run').textContent.includes('Запустить'),null,{timeout:10000});
  await page.locator('#program').fill('10 SCREEN 0:WIDTH 40:COLOR 15,4,4:CLS\n20 GOTO 20');
  await page.locator('#run').click();
  await page.waitForFunction(()=>{
    const c=document.querySelector('#text-screen');
    if(c.width!==240 || c.height!==192)return false;
    const p=c.getContext('2d').getImageData(10,21,1,1).data;
    return p[0]===89 && p[1]===86 && p[2]===215;
  },null,{timeout:10000});
  const after=await page.locator('#text-screen').evaluate(c=>[...c.getContext('2d').getImageData(10,21,1,1).data]);
  assert.deepEqual(after,[89,86,215,255]);
  await page.locator('#run').click();
  console.log('SCREEN 1 sprite visible on canvas; SCREEN 0 clears its overlay');

} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
