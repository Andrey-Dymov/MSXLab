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
  const cases=[
    {program:'10 SCREEN 2:RESTORE 15\n20 END',error:'Undefined line number in 10'},
    {program:'10 SCREEN 2:PRINT VAL("&H10000")\n20 END',error:'Overflow in 10'},
    {program:'10 SCREEN 2:COLOR ,3,\n20 END',error:'Missing operand in 10'},
    {program:'10 SCREEN 2:PRINT "Undefined line number in 10"\n20 END',error:null},
    {program:'10 SCREEN 2:PRINT "?FC ERROR IN 10"\n20 END',error:null},
  ];
  for(const entry of cases) {
    await page.reload();await page.locator('#program').fill(entry.program);await page.locator('#run').click();
    await page.waitForFunction(()=>document.querySelector('#run').textContent.includes('Запустить'),null,{timeout:10000});
    assert.equal(await page.locator('#graphics').isHidden(),false,entry.program);
    assert.equal(await page.locator('#run-error').isHidden(),entry.error===null,entry.program);
    if(entry.error)assert.match(await page.locator('#run-error').textContent(),new RegExp(entry.error),entry.program);
  }
  console.log('Graphics UI: errors shown and identical printed text not misclassified');

} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
