import test from 'node:test';
import process from 'node:process';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadEnv } from 'vite';
import { validateProductionUrls } from '../scripts/production-config.mjs';

const valid = {
  VITE_API_URL: 'https://nodep.erpp.shop/sero-web/api',
  VITE_WS_URL: 'wss://nodep.erpp.shop/sero-web/ws',
  VITE_REST_URL: 'https://pulso-democratico.fly.dev/api',
};

test('production file wins over existing local development URLs', () => {
  const env = loadEnv('production', process.cwd(), 'VITE_');
  assert.doesNotThrow(() => validateProductionUrls(env));
  for (const [key, value] of Object.entries(valid)) assert.equal(env[key], value);
  assert.match(readFileSync('.env.production', 'utf8'), /VITE_API_URL=https:\/\/nodep.erpp.shop/);
});

test('every production service rejects local destinations, plain HTTP and credentials', () => {
  for (const key of Object.keys(valid)) {
    for (const value of [undefined, '', 'http://localhost:3001/api', 'https://127.0.0.1',
      'https://10.0.0.1', 'https://[::1]', 'https://backend.local', 'https://localhost.example.local',
      'https://user:password@example.com', 'https://example.com?token=secret']) {
      assert.throws(() => validateProductionUrls({ ...valid, [key]: value }), undefined, key);
    }
  }
});

test('websocket requires WSS while HTTP APIs require HTTPS', () => {
  assert.doesNotThrow(() => validateProductionUrls(valid));
  assert.throws(() => validateProductionUrls({ ...valid, VITE_WS_URL: 'https://example.com/ws' }));
  assert.throws(() => validateProductionUrls({ ...valid, VITE_API_URL: 'wss://example.com/api' }));
});
