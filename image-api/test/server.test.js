'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

const validPrompt = '一隻藍色的小貓在森林裡開心地跳舞，牠有長長的尾巴，旁邊有黃色花朵。';

async function withServer(options, run) {
  const server = createServer(options);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

function request(url, token = 'family-secret', body = { prompt: validPrompt, language: 'zh', kind: 'picture' }) {
  return fetch(url + '/generate', {
    method: 'POST',
    headers: {
      Origin: 'https://ookay8864.github.io',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
}

test('requires an allowed origin and family token before spending a generation', async () => {
  let reservations = 0;
  let providerCalls = 0;
  await withServer({
    env: { IMAGE_ACCESS_TOKEN: 'family-secret', DASHSCOPE_API_KEY: 'test-key' },
    reserveImage: async () => { reservations += 1; return true; },
    fetchImpl: async () => { providerCalls += 1; return new Response('{}'); },
    logger: { error() {} }
  }, async url => {
    const denied = await request(url, 'wrong');
    assert.equal(denied.status, 401);
    const allowed = await request(url);
    assert.equal(allowed.status, 502);
    assert.equal(reservations, 1);
    assert.equal(providerCalls, 1);
  });
});

test('returns a safe limit response without calling the image provider', async () => {
  let providerCalls = 0;
  await withServer({
    env: { IMAGE_ACCESS_TOKEN: 'family-secret', DASHSCOPE_API_KEY: 'test-key' },
    reserveImage: async () => false,
    fetchImpl: async () => { providerCalls += 1; return new Response('{}'); },
    logger: { error() {} }
  }, async url => {
    const response = await request(url);
    assert.equal(response.status, 429);
    assert.deepEqual(await response.json(), { error: 'limit_reached' });
    assert.equal(providerCalls, 0);
  });
});

test('sends fixed generation parameters and returns only the image URL', async () => {
  let sent;
  await withServer({
    env: { IMAGE_ACCESS_TOKEN: 'family-secret', DASHSCOPE_API_KEY: 'test-key' },
    reserveImage: async () => true,
    fetchImpl: async (_url, options) => {
      sent = { url: _url, body: JSON.parse(options.body), authorization: options.headers.Authorization };
      return new Response(JSON.stringify({ data: [{ url: 'https://image.aliyuncs.com/a.png' }] }), { status: 200 });
    },
    logger: { error() {} }
  }, async url => {
    const response = await request(url);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { imageUrl: 'https://image.aliyuncs.com/a.png' });
    assert.equal(sent.body.model, 'qwen-image-3.0-pro');
    assert.equal(sent.body.size, '1024*1024');
    assert.equal(sent.body.n, 1);
    assert.equal(sent.authorization, 'Bearer test-key');
    assert.match(sent.body.prompt, /蠟筆手繪/);
  });
});
