'use strict';

const { randomUUID } = require('node:crypto');
const { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { createCard } = require('./card');

/** @typedef {{id: string, name: string, game: string, setName: string, cardNumber: string}} CardRecord */

/**
 * Loads and validates saved cards. Only a missing file is treated as empty;
 * corrupt or unreadable data is reported rather than replaced.
 * @param {string} filePath Absolute path to the collection file.
 * @returns {Readonly<CardRecord>[]} Cards in the order they were entered.
 */
function loadCards(filePath) {
  let contents;
  try {
    contents = readFileSync(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }

  const savedCards = JSON.parse(contents);
  if (!Array.isArray(savedCards)) {
    throw new Error('The collection file must contain an array of cards.');
  }

  const seenIds = new Set();
  return savedCards.map((record) => {
    const id = record?.id;
    if (typeof id !== 'string' || id.trim() === '' || seenIds.has(id)) {
      throw new Error('Saved cards must have distinct, nonblank IDs.');
    }
    seenIds.add(id);
    return Object.freeze({ id, ...createCard(record) });
  });
}

/**
 * Keeps a small collection in a JSON file. Open one instance per file in the
 * app; concurrent app processes are not supported by this storage format.
 */
class CardCollection {
  #filePath;
  #cards;

  /** @param {string} filePath Path to the collection, which need not exist yet. */
  constructor(filePath) {
    this.#filePath = resolve(filePath);
    this.#cards = loadCards(this.#filePath);
  }

  /** @returns {Readonly<CardRecord>[]} A separate list of immutable card records. */
  list() {
    return [...this.#cards];
  }

  /**
   * @param {string} id The saved card identifier, not its printed card number.
   * @returns {Readonly<CardRecord>|undefined} The matching card, if any.
   */
  find(id) {
    return this.#cards.find((card) => card.id === id);
  }

  /**
   * Validates and saves a new card with its own ID. Identical copies are allowed.
   * @param {object} fields The four card fields.
   * @returns {Readonly<CardRecord>} The saved card.
   * @throws {import('./card').CardValidationError} A required card field is invalid.
   */
  add(fields) {
    const card = Object.freeze({ id: randomUUID(), ...createCard(fields) });
    this.#save([...this.#cards, card]);
    return card;
  }

  /**
   * Replaces a card's fields without changing its ID or position in the list.
   * @param {string} id The ID of the card to update.
   * @param {object} fields The complete replacement fields.
   * @returns {Readonly<CardRecord>|undefined} The updated card, or undefined if absent.
   * @throws {import('./card').CardValidationError} A replacement field is invalid.
   */
  update(id, fields) {
    const index = this.#cards.findIndex((card) => card.id === id);
    if (index === -1) return undefined;

    const updatedCard = Object.freeze({ id, ...createCard(fields) });
    const updatedCards = [...this.#cards];
    updatedCards[index] = updatedCard;
    this.#save(updatedCards);
    return updatedCard;
  }

  /**
   * @param {string} id The ID of the card to remove.
   * @returns {boolean} Whether a card was found and its removal saved.
   */
  remove(id) {
    const remainingCards = this.#cards.filter((card) => card.id !== id);
    if (remainingCards.length === this.#cards.length) return false;

    this.#save(remainingCards);
    return true;
  }

  /**
   * Writes alongside the collection and renames the finished file into place.
   * The live collection changes only after the replacement succeeds.
   * @param {Readonly<CardRecord>[]} cards Complete replacement collection.
   */
  #save(cards) {
    mkdirSync(dirname(this.#filePath), { recursive: true });
    const temporaryPath = `${this.#filePath}.${randomUUID()}.tmp`;
    try {
      writeFileSync(temporaryPath, `${JSON.stringify(cards, null, 2)}\n`, { mode: 0o600 });
      renameSync(temporaryPath, this.#filePath);
    } catch (error) {
      try {
        unlinkSync(temporaryPath);
      } catch {
        // Do not let cleanup hide the original storage error.
      }
      throw error;
    }
    this.#cards = cards;
  }
}

module.exports = { CardCollection };
