'use strict';

const http = require('node:http');
const crypto = require('node:crypto');
const { createAliyunBudget } = require('./lib/budget');
const { validateInput, buildRequest, extractImageUrl } = require('./lib/image-service');

const DEFAULT_ORIGINS = ['https://ookay8864.github.io', 'http://localhost:8765'];
const MAX_BODY_BYTES = 8000;

function sameSecret(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function send(res, status, payload) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        req.resume();
        reject(Object.assign(new Error('Request body is too large'), { status: 413 }));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > MAX_BODY_BYTES) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function createServer({ env = process.env, reserveImage, fetchImpl = global.fetch, logger = console } = {}) {
  const origins = new Set((env.ALLOWED_ORIGINS || DEFAULT_ORIGINS.join(',')).split(',').map(value => value.trim()).filter(Boolean));
  const budget = reserveImage ? { reserve: reserveImage } : createAliyunBudget(env);

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (!origin || !origins.has(origin)) return send(res, 403, { error: 'forbidden' });
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    res.setHeader('Vary', 'Origin');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      return res.end();
    }
    if (req.method !== 'POST' || req.url !== '/generate') return send(res, 404, { error: 'not_found' });

    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!sameSecret(token, env.IMAGE_ACCESS_TOKEN)) return send(res, 401, { error: 'unauthorized' });
    if (!env.DASHSCOPE_API_KEY) return send(res, 503, { error: 'unavailable' });

    let input;
    try {
      input = validateInput(await readJson(req));
    } catch (error) {
      return send(res, error.status || 400, { error: 'invalid_request' });
    }
    if (!input) return send(res, 400, { error: 'invalid_request' });

    try {
      const reserved = await budget.reserve();
      if (!reserved) return send(res, 429, { error: 'limit_reached' });

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 120000);
      try {
        const upstream = await fetchImpl('https://dashscope.aliyuncs.com/compatible-mode/v1/images/generations', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.DASHSCOPE_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(buildRequest(input)),
          signal: controller.signal
        });
        if (!upstream.ok) {
          logger.error('Image provider request failed with status', upstream.status);
          return send(res, 502, { error: 'unavailable' });
        }
        const imageUrl = extractImageUrl(await upstream.json());
        if (!imageUrl) return send(res, 502, { error: 'unavailable' });
        return send(res, 200, { imageUrl });
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      logger.error('Image generation failed:', error && (error.code || error.name) || 'unknown');
      return send(res, 503, { error: 'unavailable' });
    }
  });
}

if (require.main === module) {
  const server = createServer();
  const port = Number(process.env.PORT || 9000);
  server.listen(port, '0.0.0.0', () => console.log(`Image API listening on ${port}`));
}

module.exports = { createServer, sameSecret, readJson };
