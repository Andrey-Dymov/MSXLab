import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const document = await readFile(new URL('../../docs/rom-data.md', import.meta.url), 'utf8');
const addresses = new Set();
for (const row of document.split('\n').filter(line => line.startsWith('| `'))) {
  const column = row.split('|')[1];
  for (const match of column.matchAll(/`([0-9A-F]{4})(?:–([0-9A-F]{4}))?`/g)) {
    const first = parseInt(match[1], 16), last = parseInt(match[2] ?? match[1], 16);
    assert.ok(first >= 0x4000 && last <= 0x7fff && first <= last);
    for (let address = first; address <= last; address++) addresses.add(address);
  }
}
assert.ok(addresses.size > 0, 'No data addresses found');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => { if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); } else { res.setHeader('content-type', 'text/html'); res.end(html); } });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const entries = [...addresses].sort((a, b) => a - b);
  const actual = await page.evaluate(entries => { const machine = WMSX.room.machine; machine.userPause(true, false); const bus = machine.eval('bus'); return entries.map(address => bus.read(address)); }, entries);
  for (let i = 0; i < entries.length; i++) assert.equal(actual[i], rom[entries[i]], `ROM mismatch at $${entries[i].toString(16).toUpperCase()}`);
  console.log(`${entries.length} classified data bytes match the mapped WebMSX PAL ROM; classification semantics not tested`);
} finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
