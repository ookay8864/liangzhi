'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { MODEL, IMAGE_SIZE, MAX_IMAGE_CALLS, validateInput, buildRequest, extractImageUrl } = require('../lib/image-service');

const validZh = '一隻藍色的小貓在森林裡開心地跳舞，牠有長長的尾巴，旁邊有黃色花朵。';
const validEn = 'A small blue cat with fluffy fur is happily jumping in a sunny forest beside yellow flowers.';

test('only accepts detailed picture descriptions in the selected language', () => {
  assert.deepEqual(validateInput({ prompt: validZh, language: 'zh', kind: 'picture' }), {
    prompt: validZh, language: 'zh', kind: 'picture'
  });
  assert.deepEqual(validateInput({ prompt: validEn, language: 'en', kind: 'pal' }), {
    prompt: validEn, language: 'en', kind: 'pal'
  });
  assert.equal(validateInput({ prompt: '畫一隻貓', language: 'zh', kind: 'picture' }), null);
  assert.equal(validateInput({ prompt: validZh, language: 'zh', kind: 'picture', size: '2048*2048' }).size, undefined);
  assert.equal(validateInput({ prompt: validZh, language: 'zh', kind: 'picture'.repeat(500) }), null);
});

test('locks image model, resolution, count and crayon style on the server', () => {
  const request = buildRequest({ prompt: validZh, language: 'zh', kind: 'picture', size: '2048*2048', n: 20 });
  assert.equal(request.model, MODEL);
  assert.equal(request.size, IMAGE_SIZE);
  assert.equal(request.n, 1);
  assert.match(request.prompt, /蠟筆手繪/);
  assert.match(request.prompt, new RegExp(validZh));
  assert.match(request.negative_prompt, /photorealistic/);
  const englishRequest = buildRequest({ prompt: validEn, language: 'en', kind: 'pal' });
  assert.match(englishRequest.prompt, /kindergarten child’s crayon drawing/);
  assert.match(englishRequest.prompt, /childlike crayon style throughout/);
  assert.equal(MAX_IMAGE_CALLS, 36);
});

test('accepts only HTTPS image URLs from the provider response', () => {
  assert.equal(extractImageUrl({ data: [{ url: 'https://images.example.test/picture.png' }] }), 'https://images.example.test/picture.png');
  assert.equal(extractImageUrl({ data: [{ url: 'javascript:alert(1)' }] }), null);
  assert.equal(extractImageUrl({ data: [] }), null);
});
