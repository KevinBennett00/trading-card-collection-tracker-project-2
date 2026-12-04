'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { test } = require('node:test');
const { createApp } = require('../src/app');

test('the starter serves its home page and returns 404 for unknown routes', async (t) => {
  const server = createApp().listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const options = { headers: { Connection: 'close' } };

  const home = await fetch(`${baseUrl}/`, options);
  assert.equal(home.status, 200);
  assert.match(await home.text(), /Trading Card Collection Tracker/);

  const missing = await fetch(`${baseUrl}/missing`, options);
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'Not found\n');
});
