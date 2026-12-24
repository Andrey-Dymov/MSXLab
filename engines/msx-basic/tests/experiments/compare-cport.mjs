// Standalone C/JS comparison; not part of the network-independent test suite.
// BASIC6502_CPORT=/absolute/path/to/cport BASIC6502_C_BIN=/absolute/path/to/mbasic node tests/experiments/compare-cport.mjs
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, mkdtempSync, rmSync, mkdirSync, writeFileSync, openSync, closeSync, readSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

const self = fileURLToPath(import.meta.url);
if (process.argv[2] === '--child') {
  const input = Buffer.from(process.argv[4], 'base64').toString('ascii'); let inputPosition = 0;
  const file = path => { if (!path || basename(path) !== path || path === '.' || path === '..') throw new Error('Invalid test file path'); return join(process.cwd(), path); };
  const readLine = () => {
    if (inputPosition >= input.length) return null;
    const end = input.indexOf('\n', inputPosition);
    const result = end < 0 ? input.slice(inputPosition) : input.slice(inputPosition, end);
    inputPosition = end < 0 ? input.length : end + 1; return result;
  };
  const machine = createMachine({
    readLine,
    readChar() { return inputPosition < input.length ? input.charCodeAt(inputPosition++) : -1; },
    readFile(path) { try { return readFileSync(file(path), 'utf8'); } catch { return null; } },
    writeFile(path, contents) { writeFileSync(file(path), contents); return true; },
    openChannel(path, mode) {
      let fd; try { fd = openSync(file(path), mode[0]); } catch { return null; }
      return { read() { const b=Buffer.alloc(1); return readSync(fd,b,0,1,null) ? b[0] : -1; }, write(value) { writeSync(fd,Buffer.from([value])); return true; }, close() { closeSync(fd); } };
    },
  });
  machine.initialize();
  machine.loadText(readFileSync(process.argv[3], 'utf8'));
  machine.run({maxStatements: 100000});
  machine.ready();
  for (let line; (line = readLine()) !== null;) { machine.processLine(line, {maxStatements:100000}); machine.ready(); }
  process.stdout.write(machine.getOutput());
} else {
  const root = process.env.BASIC6502_CPORT, executable = process.env.BASIC6502_C_BIN;
  if (!root || !executable) { console.error('Set BASIC6502_CPORT and BASIC6502_C_BIN'); process.exit(2); }
  const examples = resolve(root, 'examples'), cbin = resolve(executable);
  const files = readdirSync(examples).filter(name => /^\d\d_.*\.bas$/.test(name)).sort();
  if (files.length !== 60) throw new Error(`Expected 60 examples, got ${files.length}`);
  const temporary = mkdtempSync(join(tmpdir(), 'basic6502-compare-'));
  const normalized = text => text.replace(/\r\n/g, '\n');
  let failed = 0;
  try {
    for (const file of files) {
      const source = join(examples, file), num = Number(file.slice(0,2));
      const cdir = join(temporary, `c-${num}`), jsdir = join(temporary, `js-${num}`); mkdirSync(cdir); mkdirSync(jsdir);
      if (num === 59) {
        const fixture = join(examples, files.find(name => name.startsWith('58_')));
        const seed = spawnSync(cbin, [fixture], {cwd:cdir,input:'',encoding:'utf8',timeout:3000});
        if (seed.error || seed.status !== 0) throw new Error('Could not generate source fixture for 59');
        writeFileSync(join(jsdir,'SAVED_EXAMPLE.BAS'), readFileSync(join(cdir,'SAVED_EXAMPLE.BAS')));
      }
      const input = num === 49 ? 'ADA\n30\n' : num === 50 ? 'Z\n' : num === 59 ? 'RUN\n' : '';
      const opts = { input, encoding:'utf8', timeout:3000, maxBuffer:1024*1024 };
      const c = spawnSync(cbin, [source], {...opts,cwd:cdir});
      const js = spawnSync(process.execPath, [self, '--child', source, Buffer.from(input).toString('base64')], {...opts,input:'',cwd:jsdir});
      let fileDifference = '';
      const cfiles = readdirSync(cdir).sort(), jsfiles = readdirSync(jsdir).sort();
      if (JSON.stringify(cfiles) !== JSON.stringify(jsfiles)) fileDifference = `different files C=${cfiles} JS=${jsfiles}`;
      else for (const name of cfiles) if (!readFileSync(join(cdir,name)).equals(readFileSync(join(jsdir,name)))) { fileDifference = `different file content: ${name}`; break; }
      if (c.error || js.error || c.status !== 0 || js.status !== 0 || normalized(c.stdout) !== normalized(js.stdout) || fileDifference) {
        failed++;
        console.log(`${file}: FAIL C=${c.error?.message ?? c.status} JS=${js.error?.message ?? js.status}${fileDifference ? ' '+fileDifference : ''}`);
        if (c.stderr) console.log(`  C: ${c.stderr.slice(0, 400)}`);
        if (js.stderr) console.log(`  JS: ${js.stderr.slice(0, 400)}`);
        if (!c.error && !js.error && c.status === 0 && js.status === 0 && normalized(c.stdout) !== normalized(js.stdout)) console.log(`  C=${JSON.stringify(normalized(c.stdout).slice(0, 250))}\n  JS=${JSON.stringify(normalized(js.stdout).slice(0, 250))}`);
      } else console.log(`${file}: OK`);
    }
  } finally { rmSync(temporary, { recursive:true, force:true }); }
  console.log(`Всего: ${files.length}, совпало: ${files.length-failed}, расхождений: ${failed}; ввод 49=ADA/30, 50=Z, 59=RUN; остальные EOF; CRLF нормализованы.`);
  if (failed) process.exitCode = 1;
}
