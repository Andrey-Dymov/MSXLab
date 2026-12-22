const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');
const enginePath = process.env.MSX_BASIC_WEBMSX_PATH;
const playwrightPath = process.env.MSX_BASIC_PLAYWRIGHT_PATH;
const chromePath = process.env.MSX_BASIC_CHROME_PATH;
const diskPath = process.env.MSX_BASIC_TEST_DISK_PATH;
if (![enginePath, playwrightPath, chromePath, diskPath].every(Boolean)) throw new Error('Set WebMSX, Playwright and Chrome paths');
const engine = fs.readFileSync(enginePath);
if (crypto.createHash('sha256').update(engine).digest('hex') !== 'f24443faf9a55a018785eaf2cf291d74e19284e3785b291a2c0ef29af06b07bd') throw new Error('Unexpected WebMSX engine');
const { chromium } = require(playwrightPath);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SPEED=800;WMSX.PRESETS="DISK";WMSX.DISKA_URL="/disk.dsk";WMSX.BASIC_RUN="STARS.BAS";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = http.createServer((request, response) => {
  if (request.url === '/wmsx.js') { response.setHeader('content-type', 'text/javascript'); response.end(engine); }
  else if (request.url === '/disk.dsk') { response.setHeader('content-type', 'application/octet-stream'); response.end(fs.readFileSync(diskPath)); }
  else { response.setHeader('content-type', 'text/html'); response.end(html); }
});
(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({ executablePath: chromePath, headless: true });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => {
      const machine = window.WMSX?.room?.machine;
      if (!machine?.powerIsOn) return false;
      const bytes = machine.eval('vdp').eval('Array.from(vram.slice(0, 16384))');
      const screen = String.fromCharCode(...bytes);
      return screen.includes('STARS - INTRO') && screen.includes('DONE') && screen.includes('Ok');
    }, { timeout: 60000 });
    console.log('MSX1E: STARS.BAS executed to DONE and Ok');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
