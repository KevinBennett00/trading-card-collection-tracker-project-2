'use strict';

const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { createApp } = require('../src/app');
const { CardCollection } = require('../src/card-collection');

const cardFields = Object.freeze({
  name: 'Charizard', game: 'Pokémon', setName: 'Base Set', cardNumber: '4/102',
});

/** Runs a real HTTP server with a separate, temporary collection per test. */
async function startTestApp(t) {
  const directory = mkdtempSync(join(tmpdir(), 'collection-http-'));
  const collection = new CardCollection(join(directory, 'cards.json'));
  const server = createApp(collection).listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => {
      rmSync(directory, { recursive: true, force: true });
      if (error) reject(error);
      else resolve();
    });
  }));
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  return {
    collection,
    get: (path) => fetch(`${baseUrl}${path}`, { headers: { Connection: 'close' } }),
  };
}

test('shows a clear empty collection and serves the stylesheet', async (t) => {
  const { get } = await startTestApp(t);
  const home = await get('/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /^text\/html/);
  const html = await home.text();
  assert.match(html, /Trading Card Collection Tracker/);
  assert.match(html, /0 cards in your collection/);
  assert.match(html, /No cards yet/);
  assert.match(html, /href="\/styles\.css"/);

  const stylesheet = await get('/styles.css');
  assert.equal(stylesheet.status, 200);
  assert.match(stylesheet.headers.get('content-type'), /^text\/css/);
  assert.match(await stylesheet.text(), /\.site-header/);
});

test('lists cards and links to a detail page with all four card fields', async (t) => {
  const { collection, get } = await startTestApp(t);
  const charizard = collection.add(cardFields);
  collection.add({ ...cardFields, name: 'Pikachu' });
  const detailPath = `/cards/${charizard.id}`;

  const home = await get('/');
  assert.equal(home.status, 200);
  const listHtml = await home.text();
  assert.match(listHtml, /2 cards in your collection/);
  assert.ok(listHtml.includes(`href="${detailPath}">Charizard</a>`));
  assert.match(listHtml, /Pikachu/);

  const details = await get(`${detailPath}?from=collection`);
  assert.equal(details.status, 200);
  const detailHtml = await details.text();
  assert.match(detailHtml, /<h1>Charizard<\/h1>/);
  assert.match(detailHtml, /<dd>Pokémon<\/dd>/);
  assert.match(detailHtml, /<dd>Base Set<\/dd>/);
  assert.match(detailHtml, /<dd>4\/102<\/dd>/);
  assert.match(detailHtml, /href="\/">Back to collection/);
  assert.doesNotMatch(detailHtml, /Pikachu/);
});

test('displays special characters as text on the list and detail pages', async (t) => {
  const { collection, get } = await startTestApp(t);
  const card = collection.add({ ...cardFields, name: `Red & Blue <demo> "1" '2'` });
  const expectedName = 'Red &amp; Blue &lt;demo&gt; &quot;1&quot; &#39;2&#39;';
  const listHtml = await (await get('/')).text();
  const detailHtml = await (await get(`/cards/${card.id}`)).text();
  assert.match(listHtml, /1 card in your collection/);
  assert.ok(listHtml.includes(`>${expectedName}</a>`));
  assert.ok(detailHtml.includes(`<h1>${expectedName}</h1>`));
  assert.ok(detailHtml.includes(`<title>${expectedName} | Trading Card Collection Tracker</title>`));
});

test('returns useful 404 pages for missing cards and unknown routes', async (t) => {
  const { get } = await startTestApp(t);
  for (const path of ['/cards/missing', '/cards/%ZZ']) {
    const response = await get(path);
    assert.equal(response.status, 404);
    assert.match(await response.text(), /Card not found/);
  }

  const missingPage = await get('/missing');
  assert.equal(missingPage.status, 404);
  assert.match(await missingPage.text(), /Page not found/);
});
