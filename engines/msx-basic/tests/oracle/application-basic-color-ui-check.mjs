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
  await page.locator('#program').fill('10 PRINT "BEFORE"\n20 COLOR 2,3,7\n30 PRINT "AFTER":END');
  await page.locator('#run').click();
  await page.waitForFunction(()=>document.querySelector('#run').textContent.includes('Запустить'),null,{timeout:10000});
  const result=await page.locator('#screen').evaluate(element=>({text:element.textContent,fg:getComputedStyle(element).color,bg:getComputedStyle(element).backgroundColor}));
  assert.match(result.text,/BEFORE[\s\S]*AFTER/);
  assert.equal(result.fg,'rgb(64, 183, 74)');assert.equal(result.bg,'rgb(117, 207, 126)');
  console.log('COLOR text UI: existing and new text preserved, foreground/background updated');

} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
