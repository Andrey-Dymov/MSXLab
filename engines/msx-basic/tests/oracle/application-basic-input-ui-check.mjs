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
  await page.locator('#program').fill('10 IF STRIG(2)=0 THEN 10\n20 PRINT "N"\n30 IF STRIG(2) THEN 30\n40 PRINT "RELEASED"\n50 IF STRIG(4)=0 THEN 50\n60 PRINT "M":END');
  await page.locator('#run').click();
  const editor=page.locator('#program');await editor.focus();await page.keyboard.press('End');await page.keyboard.type(' zxn m');
  assert.match(await editor.inputValue(),/ zxn m$/,'typing in the source editor must not be captured as game input');
  await page.locator('#run').focus();await page.keyboard.down('n');
  await page.waitForFunction(()=>document.querySelector('#screen').textContent.includes('N'),null,{timeout:10000});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await page.waitForFunction(()=>document.querySelector('#screen').textContent.includes('RELEASED'),null,{timeout:10000});
  await page.keyboard.up('n');await page.keyboard.down('m');
  await page.waitForFunction(()=>document.querySelector('#run').textContent.includes('Запустить'),null,{timeout:10000});
  assert.match(await page.locator('#screen').textContent(),/N[\s\S]*RELEASED[\s\S]*M/);
  await page.reload();
  await page.locator('#program').fill('10 ON STRIG GOSUB 100:STRIG(0) ON\n20 GOTO 20\n100 PRINT "XYZ":RETURN');
  await page.locator('#run').click();await page.keyboard.down('Space');
  await page.waitForFunction(()=>document.querySelector('#screen').textContent.includes('XYZ'),null,{timeout:10000});
  await page.waitForTimeout(500);assert.equal(((await page.locator('#screen').textContent()).match(/XYZ/g)||[]).length,1);
  await page.keyboard.up('Space');await page.waitForTimeout(200);await page.keyboard.down('Space');
  await page.waitForFunction(()=>((document.querySelector('#screen').textContent.match(/XYZ/g)||[]).length===2),null,{timeout:10000});
  await page.keyboard.up('Space');await page.locator('#run').click();
  console.log('Browser input: editor typing, N/M, blur release and ON STRIG(0) press/release verified');
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
