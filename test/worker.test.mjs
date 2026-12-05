import { test } from 'node:test';
import assert from 'node:assert/strict';

import worker, { buildSSML } from '../worker/index.js';

const env = {
  TOKEN: 'secret',
  AZURE_KEY: 'k',
  AZURE_REGION: 'japaneast',
  ASSETS: { fetch: async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }) },
};
const call = (path, init) => worker.fetch(new Request('https://x.test' + path, init), env);
const post = (path, body) => call(path, { method: 'POST', body });

test('靜態檔帶安全標頭', async () => {
  const res = await call('/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-security-policy'), /script-src 'self';/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('/tts 擋掉錯的方法、token 和 body', async () => {
  assert.equal((await call('/tts')).status, 405);
  assert.equal((await post('/tts', '{}')).status, 403);
  assert.equal((await post('/tts?t=wrong', '{}')).status, 403);
  assert.equal((await post('/tts?t=secret', 'not json')).status, 400);
  assert.equal((await post('/tts?t=secret', 'null')).status, 400);
});

test('/tts 轉送到 Azure 並回傳音檔', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('mp3'));
  const res = await post('/tts?t=secret', JSON.stringify({ text: 'record', ipa: 'ɹəˈkɔɹd' }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'audio/mpeg');
  const [url, init] = upstream.mock.calls[0].arguments;
  assert.match(url, /^https:\/\/japaneast\.tts\.speech\.microsoft\.com\//);
  assert.match(init.body, /ph="ɹəˈkɔɹd"/);
});

test('SSML 逃脫使用者輸入，不合法的聲音名稱換成預設', () => {
  const ssml = buildSSML({ text: '<b>&', ipa: '"x', voice: '"><evil' });
  assert.ok(ssml.includes('&lt;b&gt;&amp;'));
  assert.ok(ssml.includes('ph="&quot;x"'));
  assert.ok(ssml.includes('name="en-US-AvaNeural"'));
});
