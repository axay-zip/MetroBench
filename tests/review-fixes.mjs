import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const yaml = await server.ssrLoadModule('/src/lib/utils/yaml.ts');
const jpeg = await server.ssrLoadModule('/src/lib/utils/jpegMeta.ts');
const cron = await server.ssrLoadModule('/src/lib/utils/cronExplain.ts');
const routing = await server.ssrLoadModule('/src/lib/routing.ts');
const net = await server.ssrLoadModule('/src/lib/security/networkGuard.ts');
const calc = await server.ssrLoadModule('/src/lib/utils/calculator.ts');

const yamlOut = yaml.toYaml({ 'a:b': 1, flag: 'no', items: [{ name: 'a', child: { x: 1 } }] });
assert.match(yamlOut, /"a:b"/, 'colon keys must be quoted');
assert.match(yamlOut, /"no"/, 'YAML boolean-like strings must be quoted');
assert.doesNotMatch(yamlOut, /^a:b:/m);

const comment = [0xff, 0xd8, 0xff, 0xfe, 0x00, 0x09, 0x73, 0x65, 0x63, 0x72, 0x65, 0x74, 0x21, 0xff, 0xd9];
const stripped = jpeg.stripJpegMetadata(new Uint8Array(comment));
assert.deepEqual(Array.from(stripped), [0xff, 0xd8, 0xff, 0xd9]);

const schedule = cron.explainCron('0 9 * * 1-5');
assert.match(schedule, /09:00|9:00/);
assert.match(schedule, /Monday/);
assert.doesNotMatch(schedule, /day-of-week "1-5"/);

assert.equal(routing.viewToHash({ kind: 'tool', toolId: 'pqc-encryptor' }), '#/tool/pqc-encryptor');
assert.deepEqual(routing.hashToView('#/tool/pqc-encryptor'), { kind: 'tool', toolId: 'pqc-encryptor' });
assert.deepEqual(routing.hashToView('#/security'), { kind: 'pqc-compliance' });
assert.deepEqual(routing.hashToView('#/nope'), { kind: 'dashboard' });

assert.equal(net.isLocalRequest('https://example.com/probe', 'http://127.0.0.1:5173/'), false);
assert.equal(net.isLocalRequest('blob:http://127.0.0.1:5173/uuid', 'http://127.0.0.1:5173/'), true);
assert.equal(net.isLocalRequest('/sw.js', 'http://127.0.0.1:5173/'), true);

assert.deepEqual(calc.evaluateExpression('2+3*4'), { ok: true, value: '14' });
assert.deepEqual(calc.evaluateExpression('(2+3)*4'), { ok: true, value: '20' });
assert.deepEqual(calc.evaluateExpression('10%'), { ok: true, value: '0.1' });
assert.equal(calc.evaluateExpression('8/0').ok, false);

await server.close();
console.log('review-fixes: ok');
