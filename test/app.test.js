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
  const send = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    redirect: 'manual', ...options, headers: { Connection: 'close', ...options.headers },
  });
  return {
    collection,
    filePath: join(directory, 'cards.json'),
    get: (path) => send(path),
    post: (path, fields) => send(path, { method: 'POST', body: new URLSearchParams(fields) }),
    send,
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

/** Reads the token embedded in the HTML form, as a browser would submit it. */
function readToken(html) {
  const match = html.match(/name="formToken" value="([a-f0-9]+)"/);
  assert.ok(match, 'the form must contain a token');
  return match[1];
}

test('opens the add form, saves the card, and redirects to its details', async (t) => {
  const { collection, filePath, get, post } = await startTestApp(t);
  assert.match(await (await get('/')).text(), /href="\/cards\/new">Add card/);

  const form = await get('/cards/new');
  assert.equal(form.status, 200);
  const html = await form.text();
  assert.match(html, /method="post" action="\/cards\/new"/);
  assert.match(html, /name="cardNumber" type="text" value="" required/);

  const saved = await post('/cards/new', { ...cardFields, formToken: readToken(html) });
  await saved.text();
  assert.equal(saved.status, 303);
  const [card] = collection.list();
  assert.deepEqual(card, { id: card.id, ...cardFields });
  assert.equal(saved.headers.get('location'), `/cards/${card.id}`);
  assert.match(await (await get(saved.headers.get('location'))).text(), /<h1>Charizard<\/h1>/);
  assert.deepEqual(new CardCollection(filePath).list(), [card]);
});

test('shows field errors and preserves typed values when an add is invalid', async (t) => {
  const { collection, get, post } = await startTestApp(t);
  const formToken = readToken(await (await get('/cards/new')).text());
  const invalid = await post('/cards/new', { ...cardFields, name: 'Red & Blue', game: ' ', cardNumber: '', formToken });
  assert.equal(invalid.status, 422);
  const html = await invalid.text();
  assert.match(html, /value="Red &amp; Blue"/);
  assert.match(html, /aria-describedby="game-error"/);
  assert.match(html, /Game is required/);
  assert.match(html, /Card number is required/);
  assert.deepEqual(collection.list(), []);
});

test('prefills the edit form and saves changes under the same card ID', async (t) => {
  const { collection, filePath, get, post } = await startTestApp(t);
  const card = collection.add(cardFields);
  const path = `/cards/${card.id}/edit`;
  assert.ok((await (await get(`/cards/${card.id}`)).text()).includes(`href="${path}">Edit card`));
  const form = await get(path);
  assert.equal(form.status, 200);
  const html = await form.text();
  assert.match(html, /name="cardNumber" type="text" value="4\/102"/);
  assert.match(html, /value="Pokémon"/);

  const changes = { ...cardFields, cardNumber: '006' };
  const saved = await post(path, { ...changes, formToken: readToken(html) });
  await saved.text();
  assert.equal(saved.status, 303);
  assert.equal(saved.headers.get('location'), `/cards/${card.id}`);
  assert.deepEqual(new CardCollection(filePath).find(card.id), { id: card.id, ...changes });
});

test('rejects an invalid edit without changing the persisted card', async (t) => {
  const { collection, filePath, get, post } = await startTestApp(t);
  const card = collection.add(cardFields);
  const path = `/cards/${card.id}/edit`;
  const formToken = readToken(await (await get(path)).text());
  const invalid = await post(path, { ...cardFields, setName: '', formToken });
  assert.equal(invalid.status, 422);
  assert.match(await invalid.text(), /Set name is required/);
  assert.deepEqual(new CardCollection(filePath).find(card.id), card);
});

test('removes a card only on confirmation and keeps other copies', async (t) => {
  const { collection, filePath, get, post } = await startTestApp(t);
  const first = collection.add(cardFields);
  const second = collection.add(cardFields);
  const detailPath = `/cards/${first.id}`;
  const removePath = `${detailPath}/remove`;
  assert.ok((await (await get(detailPath)).text()).includes(`href="${removePath}">Remove card`));
  const confirm = await get(removePath);
  assert.equal(confirm.status, 200);
  const html = await confirm.text();
  assert.match(html, /Remove <strong>Charizard<\/strong> from the collection\?/);
  assert.ok(html.includes(`href="${detailPath}">Cancel`));
  assert.deepEqual(collection.list(), [first, second]);

  const removed = await post(removePath, { formToken: readToken(html) });
  await removed.text();
  assert.equal(removed.status, 303);
  assert.equal(removed.headers.get('location'), '/');
  assert.deepEqual(new CardCollection(filePath).list(), [second]);
  const missing = await get(detailPath);
  assert.equal(missing.status, 404);
  await missing.text();
});

test('returns a card-not-found page for missing edit and remove targets', async (t) => {
  const { get, post } = await startTestApp(t);
  for (const action of ['edit', 'remove']) {
    const path = `/cards/missing/${action}`;
    for (const response of [await get(path), await post(path, {})]) {
      assert.equal(response.status, 404);
      assert.match(await response.text(), /Card not found/);
    }
  }
});

test('rejects an unverified form without removing a card or adding one', async (t) => {
  const { collection, post } = await startTestApp(t);
  const card = collection.add(cardFields);
  const invalidAdd = await post('/cards/new', cardFields);
  const invalidRemove = await post(`/cards/${card.id}/remove`, { formToken: 'expired' });
  for (const response of [invalidAdd, invalidRemove]) {
    assert.equal(response.status, 403);
    assert.match(await response.text(), /Reopen the form/);
  }
  assert.deepEqual(collection.list(), [card]);
});

test('returns a clear error for an unsupported form type or oversized request', async (t) => {
  const { collection, post, send } = await startTestApp(t);
  const invalid = await send('/cards/new', { method: 'POST', body: '{}' });
  assert.equal(invalid.status, 415);
  assert.match(await invalid.text(), /Use the form on the collection website/);
  const oversized = await post('/cards/new', { name: 'a'.repeat(16 * 1024) });
  assert.equal(oversized.status, 413);
  assert.match(await oversized.text(), /The form is too large/);
  assert.deepEqual(collection.list(), []);
});
