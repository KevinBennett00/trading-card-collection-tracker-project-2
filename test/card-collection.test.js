'use strict';

const assert = require('node:assert/strict');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { CardValidationError } = require('../src/card');
const { CardCollection } = require('../src/card-collection');

const charizard = Object.freeze({
  name: 'Charizard', game: 'Pokémon', setName: 'Base Set', cardNumber: '4/102',
});

/** Creates a path in an isolated temporary directory cleaned up after this test. */
function testFile(t) {
  const directory = mkdtempSync(join(tmpdir(), 'card-collection-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return join(directory, 'cards.json');
}

test('starts empty and handles missing IDs without writing a file', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  assert.deepEqual(collection.list(), []);
  assert.equal(collection.find('missing'), undefined);
  assert.equal(collection.update('missing', charizard), undefined);
  assert.equal(collection.remove('missing'), false);
  assert.equal(existsSync(filePath), false);
});

test('adds and finds separate copies of the same card, in order', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  const first = collection.add({ ...charizard, id: 'untrusted' });
  const second = collection.add(charizard);
  assert.notEqual(first.id, 'untrusted');
  assert.notEqual(first.id, second.id);
  assert.deepEqual(first, { id: first.id, ...charizard });
  assert.deepEqual(collection.find(second.id), second);
  assert.deepEqual(new CardCollection(filePath).list(), [first, second]);
});

test('callers cannot mutate records or change the collection through list', (t) => {
  const collection = new CardCollection(testFile(t));
  const savedCard = collection.add(charizard);
  const snapshot = collection.list();
  snapshot.pop();
  assert.throws(() => { savedCard.name = 'Changed'; }, TypeError);
  assert.deepEqual(collection.list(), [savedCard]);
  assert.equal(collection.find(savedCard.id).name, 'Charizard');
});

test('updates a card without changing its ID, position, or other cards', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  const original = collection.add(charizard);
  const another = collection.add({ ...charizard, name: 'Pikachu' });
  const edited = collection.update(original.id, { ...charizard, cardNumber: '006' });
  assert.deepEqual(edited, { id: original.id, ...charizard, cardNumber: '006' });
  assert.deepEqual(collection.list(), [edited, another]);
  assert.deepEqual(new CardCollection(filePath).find(original.id), edited);
});

test('removes only the selected copy and persists the removal when reopened', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  const first = collection.add(charizard);
  const second = collection.add(charizard);
  assert.equal(collection.remove(first.id), true);
  assert.equal(collection.remove(first.id), false);
  assert.equal(collection.find(first.id), undefined);
  assert.deepEqual(new CardCollection(filePath).list(), [second]);
});

test('rejects invalid adds and updates without altering memory or the file', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  assert.throws(() => collection.add({ ...charizard, game: '' }), CardValidationError);
  assert.equal(existsSync(filePath), false);

  const savedCard = collection.add(charizard);
  const originalContents = readFileSync(filePath, 'utf8');
  assert.throws(() => collection.update(savedCard.id, { ...charizard, name: ' ' }), CardValidationError);
  assert.deepEqual(collection.list(), [savedCard]);
  assert.equal(readFileSync(filePath, 'utf8'), originalContents);
});

test('creates a missing parent directory the first time a card is saved', (t) => {
  const filePath = join(testFile(t), 'saved', 'cards.json');
  const collection = new CardCollection(filePath);
  const savedCard = collection.add(charizard);
  assert.deepEqual(new CardCollection(filePath).list(), [savedCard]);
});

test('does not change the live list or leave a temporary file if replacement fails', (t) => {
  const filePath = testFile(t);
  const collection = new CardCollection(filePath);
  mkdirSync(filePath);

  assert.throws(() => collection.add(charizard));
  assert.deepEqual(collection.list(), []);
  assert.deepEqual(readdirSync(join(filePath, '..')), ['cards.json']);
});

const damagedFiles = [
  ['malformed JSON', '{', SyntaxError],
  ['unexpected file format', '{}', /must contain an array/],
  ['missing record ID', JSON.stringify([charizard]), /distinct, nonblank IDs/],
  ['duplicate record IDs', JSON.stringify([{ ...charizard, id: 'same' }, { ...charizard, id: 'same' }]), /distinct, nonblank IDs/],
  ['invalid card fields', JSON.stringify([{ ...charizard, id: 'card', cardNumber: '' }]), CardValidationError],
];

for (const [label, contents, expectedError] of damagedFiles) {
  test(`reports ${label} without replacing the saved file`, (t) => {
    const filePath = testFile(t);
    writeFileSync(filePath, contents);
    assert.throws(() => new CardCollection(filePath), expectedError);
    assert.equal(readFileSync(filePath, 'utf8'), contents);
  });
}
