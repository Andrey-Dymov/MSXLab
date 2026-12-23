import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) {
  if (!process.env[name]) throw new Error(`Missing ${name}`);
}
const root = fileURLToPath(new URL('../../', import.meta.url));
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  const path = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) { res.writeHead(403).end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }); res.end(data); }
  catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/src/browser/index.html`);
  await page.locator('#run').click();
  await page.getByText('Не удалось выполнить: Сначала выберите локальный ROM MSX1 PAL.').waitFor();
  await page.locator('#rom').setInputFiles(process.env.MSX_BASIC_ROM_PATH);
  await page.getByText('ROM MSX1 PAL проверен').waitFor();
  await page.locator('#run').click();
  await page.waitForFunction(() => document.querySelector('#screen').textContent === ' 2 \n');
  assert.equal(await page.locator('#screen').textContent(), ' 2 \n');
  await page.locator('#program').fill('10PRINT 42\n20END');
  await page.locator('#run').click();
  await page.waitForFunction(() => document.querySelector('#screen').textContent === ' 42 \n');
  await page.locator('#program').fill('10 PRINT 10/0\n20 END');
  await page.locator('#run').click();
  await page.waitForFunction(() => document.querySelector('#screen').textContent === '\x07Division by zero in 10Ok\n');
  await page.locator('#rom').setInputFiles({ name: 'wrong.rom', mimeType: 'application/octet-stream', buffer: Buffer.alloc(32768) });
  await page.getByText('Это не проверенный ROM MSX1 PAL.').waitFor();
  await page.locator('#run').click();
  await page.getByText('Не удалось выполнить: Сначала выберите локальный ROM MSX1 PAL.').waitFor();
  console.log('Browser UI: local PAL ROM selection, BASIC programs, division error and invalid-ROM rejection passed');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
