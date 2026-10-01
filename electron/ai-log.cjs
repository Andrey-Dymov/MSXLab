const fs = require('node:fs/promises'), path = require('node:path');
const queues = new Map(), MAX_BYTES = 2 * 1024 * 1024;
function clean(value, secrets = [], depth = 0) {
  if (depth > 6) return '[omitted]';
  if (typeof value === 'string') {
    for (const secret of secrets) if (typeof secret === 'string' && secret) value = value.split(secret).join('[redacted]');
    return value.replace(/Bearer\s+[^\s"'<>]+/gi, 'Bearer [redacted]').replace(/\bsk-[A-Za-z0-9_-]{8,}/g, '[redacted]').slice(0, 4000);
  }
  if (Array.isArray(value)) return value.slice(0, 100).map(v => clean(v, secrets, depth + 1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([key]) => !/^(api.?key|authorization|headers|encryptedKey|password|secret|secrets|access.?token|refresh.?token|messages|prompt|context|content|stamp|requestBody)$/i.test(key)).slice(0, 80).map(([key, v]) => [key, clean(v, secrets, depth + 1)]));
  return value;
}
const filePath = dir => path.join(dir, 'logs', 'ai-errors.jsonl');
function append(dir, entry, { secrets = [] } = {}) {
  const file = filePath(dir), record = clean({ ...entry, timestamp: new Date().toISOString() }, secrets);
  const line = JSON.stringify(record) + '\n';
  const next = (queues.get(file) || Promise.resolve()).catch(() => {}).then(async () => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    let size = 0; try { size = (await fs.stat(file)).size; } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (size && size + Buffer.byteLength(line) > MAX_BYTES) { await fs.rm(file + '.1', { force: true }); await fs.rename(file, file + '.1'); }
    await fs.appendFile(file, line, { mode: 0o600 });
    await fs.chmod(file, 0o600);
    return { path: file };
  });
  queues.set(file, next);
  next.finally(() => { if (queues.get(file) === next) queues.delete(file); }).catch(() => {});
  return next;
}
async function read(dir) {
  const file = filePath(dir); await (queues.get(file) || Promise.resolve()).catch(() => {});
  const entries = [];
  for (const name of [file + '.1', file]) {
    let data; try { data = await fs.readFile(name, 'utf8'); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    for (const line of data.split('\n')) { if (!line.trim()) continue; try { entries.push(JSON.parse(line)); } catch {} }
  }
  return { path: file, entries: entries.slice(-100) };
}
module.exports = { append, read, clean };
