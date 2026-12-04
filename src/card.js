'use strict';

const fieldLabels = Object.freeze({
  name: 'Name',
  game: 'Game',
  setName: 'Set name',
  cardNumber: 'Card number',
});

/**
 * Reports all invalid fields so the form can show every problem at once.
 */
class CardValidationError extends Error {
  /** @param {Record<string, string>} fieldErrors Messages keyed by card field. */
  constructor(fieldErrors) {
    super('Each card field must contain text.');
    this.name = 'CardValidationError';
    this.fieldErrors = Object.freeze({ ...fieldErrors });
  }
}

/**
 * Builds an immutable card from the four required text fields. Keeps input text
 * as entered and treats card numbers as labels, not numeric quantities.
 * @param {object} fields Candidate card fields, typically from a form.
 * @returns {{name: string, game: string, setName: string, cardNumber: string}}
 * @throws {CardValidationError} One or more fields are missing, blank, or not text.
 */
function createCard(fields) {
  const input = fields ?? {};
  const card = {};
  const fieldErrors = {};

  for (const [field, label] of Object.entries(fieldLabels)) {
    const value = input[field];
    if (typeof value !== 'string' || value.trim() === '') {
      fieldErrors[field] = `${label} is required.`;
    } else {
      card[field] = value;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new CardValidationError(fieldErrors);
  }

  return Object.freeze(card);
}

module.exports = { createCard, CardValidationError, fieldLabels };
