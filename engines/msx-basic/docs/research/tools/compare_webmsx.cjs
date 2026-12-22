const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');

const romPath = process.env.MSX_BASIC_ROM_PATH;
const enginePath = process.env.MSX_BASIC_WEBMSX_PATH;
const playwrightPath = process.env.MSX_BASIC_PLAYWRIGHT_PATH;
const chromePath = process.env.MSX_BASIC_CHROME_PATH;
if (![romPath, enginePath, playwrightPath, chromePath].every(Boolean)) {
  throw new Error('Set MSX_BASIC_ROM_PATH, MSX_BASIC_WEBMSX_PATH, MSX_BASIC_PLAYWRIGHT_PATH and MSX_BASIC_CHROME_PATH');
}
const { chromium } = require(playwrightPath);
const expected = fs.readFileSync(romPath);
if (expected.length !== 32768 || crypto.createHash('sha1').update(expected).digest('hex') !== 'e998f0c441f4f1800ef44e42cd1659150206cf79') {
  throw new Error('Unexpected PAL ROM');
}
const engine = fs.readFileSync(enginePath);
if (crypto.createHash('sha256').update(engine).digest('hex') !== 'f24443faf9a55a018785eaf2cf291d74e19284e3785b291a2c0ef29af06b07bd') {
  throw new Error('Unexpected WebMSX engine');
}
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = http.createServer((request, response) => {
  if (request.url === '/wmsx.js') {
    response.setHeader('content-type', 'text/javascript');
    response.end(engine);
  } else {
    response.setHeader('content-type', 'text/html');
    response.end(html);
  }
});

(async () => {
  let browser;
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    browser = await chromium.launch({ executablePath: chromePath, headless: true });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
    const observed = await page.evaluate(() => {
      const machine = WMSX.room.machine;
      machine.userPause(true, false);
      const bus = machine.eval('bus');
      return Array.from({ length: 32768 }, (_, address) => bus.read(address));
    });
    const differences = [];
    for (let address = 0; address < expected.length; address++) {
      if (expected[address] !== observed[address]) differences.push(address);
    }
    const expectedDifferences = Array.from({ length: 21 }, (_, index) => 0xe1 + index);
    if (JSON.stringify(differences) !== JSON.stringify(expectedDifferences)) {
      throw new Error(`Unexpected differences: ${differences.map(x => x.toString(16)).join(', ')}`);
    }
    console.log('ROM comparison: 32768 bytes, 21 differences at $00E1–$00F5');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
