'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createCard, CardValidationError } = require('../src/card');

const validCard = {
  name: 'Charizard',
  game: 'Pokémon',
  setName: 'Base Set',
  cardNumber: '4/102',
};

test('creates a separate immutable card with exactly the four card fields', () => {
  const input = { ...validCard, unrelated: 'ignored' };
  const card = createCard(input);
  input.name = 'Changed';

  assert.deepEqual(card, validCard);
  assert.equal(Object.isFrozen(card), true);
});

test('retains card-number text and does not silently normalize input', () => {
  const input = { ...validCard, name: '  Charizard ', cardNumber: 'SV001/SV122' };

  assert.deepEqual(createCard(input), input);
  assert.equal(createCard({ ...input, cardNumber: '004' }).cardNumber, '004');
});

const invalidValues = [
  ['missing', undefined],
  ['null', null],
  ['empty', ''],
  ['whitespace only', ' \t\n '],
  ['not a string', 42],
];

for (const field of Object.keys(validCard)) {
  for (const [description, value] of invalidValues) {
    test(`rejects ${description} ${field} without flagging other fields`, () => {
      assert.throws(() => createCard({ ...validCard, [field]: value }), (error) => {
        assert.ok(error instanceof CardValidationError);
        assert.deepEqual(Object.keys(error.fieldErrors), [field]);
        assert.match(error.fieldErrors[field], / is required\.$/);
        return true;
      });
    });
  }
}

test('reports all missing fields together when given no card', () => {
  assert.throws(() => createCard(), (error) => {
    assert.ok(error instanceof CardValidationError);
    assert.deepEqual(error.fieldErrors, {
      name: 'Name is required.',
      game: 'Game is required.',
      setName: 'Set name is required.',
      cardNumber: 'Card number is required.',
    });
    return true;
  });
});
