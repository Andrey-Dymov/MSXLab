const assert = require('node:assert/strict'), fs = require('node:fs/promises'), os = require('node:os'), path = require('node:path');
const log = require('../electron/ai-log.cjs'), ai = require('../electron/ai.cjs');
(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'msxlab-ai-log-'));
  try {
    const secret = 'fixture-secret-123';
    await Promise.all(Array.from({ length: 30 }, (_, index) => log.append(dir, { index, error: 'Bearer ' + secret, apiKey: secret, context: 'private source' }, { secrets: [secret] })));
    let result = await log.read(dir);
    assert.deepEqual(result.entries.map(e => e.index), Array.from({ length: 30 }, (_, i) => i));
    const raw = await fs.readFile(result.path, 'utf8'); assert(!raw.includes(secret)); assert(!raw.includes('private source'));
    assert.equal((await fs.stat(result.path)).mode & 0o777, 0o600);
    await Promise.all(Array.from({ length: 550 }, (_, index) => log.append(dir, { index, error: 'x'.repeat(4000) })));
    result = await log.read(dir); assert.equal(result.entries.length, 100); assert.equal(result.entries.at(-1).index, 549);
    assert((await fs.stat(result.path)).size < 2 * 1024 * 1024); assert((await fs.stat(result.path + '.1')).size < 2 * 1024 * 1024);
    const config = { enabled: true, baseUrl: 'https://provider.example/v1', models: ['first', 'second'] }, events = [];
    let calls = 0;
    const output = await ai.chat(config, [{ role: 'user', content: 'КОД' }], { apiKey: secret, onDiagnostic: e => events.push(e), fetchImpl: async () => ++calls === 1 ? { ok: false, status: 429, text: async () => 'rate limit ' + secret } : { ok: true, status: 200, text: async () => JSON.stringify({ model: 'second', choices: [{ finish_reason: 'length', message: { content: 'answer' } }], usage: { total_tokens: 100 } }) } });
    assert.equal(output.text, 'answer'); assert.equal(events[0].kind, 'http-error'); assert.equal(events[0].fallback, true); assert.equal(events[0].status, 429); assert(!JSON.stringify(events).includes(secret));
    assert.equal(events[1].kind, 'response'); assert.equal(events[1].finishReason, 'length'); assert.equal(events[1].usage.total_tokens, 100); assert.equal(events[1].messageSizes[0].bytes, 6); assert(!JSON.stringify(events).includes('answer'));
    assert.equal(events[1].requestedModel, 'second');
    assert.equal(events[0].chatCallId, events[1].chatCallId);
    const diagnostic = require('../electron/ai-diagnostics.cjs');
    const context = { requestId: 'operation-1', operation: 'ai:data', metadata: { taskId: 'task-1' }, secrets: [secret], responsePreview: 'old repair answer' };
    const persistent = await ai.chat(config, [{ role: 'user', content: 'private input' }], { apiKey: secret,
      onDiagnostic: event => diagnostic.record(dir, context, event),
      fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify({ model: 'actual-provider-model', choices: [{ message: { content: 'private successful answer' }, finish_reason: 'stop' }], usage: { total_tokens: 12 } }) }) });
    const saved = (await log.read(dir)).entries.at(-1);
    assert.equal(saved.kind, 'response'); assert.equal(saved.model, 'actual-provider-model'); assert.equal(saved.requestedModel, 'first');
    assert.equal(saved.requestId, 'operation-1'); assert.equal(saved.metadata.taskId, 'task-1'); assert.equal(saved.usage.total_tokens, 12);
    assert.notEqual(saved.chatCallId, events[1].chatCallId); assert.equal(context.response.model, persistent.model);
    assert(!JSON.stringify(saved).includes('private')); assert(!JSON.stringify(saved).includes('old repair answer')); assert(!JSON.stringify(saved).includes(secret));
    const collect = [];
    await assert.rejects(ai.chat(config, [{ role: 'user', content: 'x' }], { apiKey: secret, onDiagnostic: e => collect.push(e), fetchImpl: async () => { const e = Error('connection ' + secret); e.name = 'TimeoutError'; throw e; } }), /connection/);
    assert.equal(collect[0].kind, 'network-error'); assert(!JSON.stringify(collect).includes(secret));
    await assert.rejects(ai.chat(config, [{ role: 'user', content: 'x' }], { apiKey: secret, onDiagnostic: e => collect.push(e), fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{bad' }) }), SyntaxError);
    assert.equal(collect.at(-1).kind, 'response-json-error'); assert.equal(collect.at(-1).responseChars, 4);
    await assert.rejects(ai.chat(config, [{ role: 'user', content: 'x' }], { apiKey: secret, onDiagnostic: e => collect.push(e), fetchImpl: async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ finish_reason: 'content_filter', message: {} }] }) }) }), /no text/);
    assert.equal(collect.at(-1).kind, 'response-no-text'); assert.equal(collect.at(-1).finishReason, 'content_filter');
    await assert.rejects(ai.chat(config, [{ role: 'user', content: 'x' }], { apiKey: secret, onDiagnostic: () => { throw Error('logger failed'); }, fetchImpl: async () => ({ ok: false, status: 401, text: async () => 'Unauthorized' }) }), /HTTP 401/);
    console.log('PASS persistent AI diagnostics: concurrent appends, rotation, last 100, private keys, fallback/status/size/timeout/JSON and harmless logger failures');
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
