'use strict';

const { createServer } = require('node:http');
const { randomBytes } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { CardValidationError, fieldLabels } = require('./card');
const { FormRequestError, readFormBody } = require('./form-body');
const { cardPath, renderCardForm, renderCollection, renderDetails, renderMessage, renderRemoval } = require('./views');

const stylesheet = readFileSync(join(__dirname, '../public/styles.css'));

/** Sends an HTML page with the selected HTTP status and security headers. */
function sendPage(response, status, html) {
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(html);
}

/** Redirects a successful submission to a GET so refresh does not repeat it. */
function redirectAfterSave(response, path) {
  response.writeHead(303, { Location: path });
  response.end();
}

/** Returns the shared 404 response for a missing or removed card. */
function sendMissingCard(response) {
  return sendPage(response, 404, renderMessage('Card not found', 'This card is not in the collection.'));
}

/** Verifies the form was loaded from this app and returns its submitted fields. */
async function readVerifiedForm(request, token) {
  const form = await readFormBody(request);
  if (form.get('formToken') !== token) {
    throw new FormRequestError(403, 'Reopen the form from the collection and try again.');
  }
  return form;
}

/**
 * Saves a new or edited card using the collection's validation and persistence.
 * Redisplays the submitted fields with errors if validation fails.
 */
async function submitCardForm(request, response, collection, token, cardId) {
  const form = await readVerifiedForm(request, token);
  const values = Object.fromEntries(Object.keys(fieldLabels).map((name) => [name, form.get(name) ?? '']));

  let saved;
  try {
    saved = cardId === undefined ? collection.add(values) : collection.update(cardId, values);
  } catch (error) {
    if (!(error instanceof CardValidationError)) throw error;
    return sendPage(response, 422, renderCardForm(token, { cardId, values, errors: error.fieldErrors }));
  }

  if (!saved) return sendMissingCard(response);
  return redirectAfterSave(response, cardPath(saved.id));
}

/**
 * Interprets the ID captured by a matching URL. A malformed encoding is not
 * a valid card ID, so it can be handled as a missing record.
 * @param {string} segment The encoded card ID segment in the URL.
 * @returns {string|undefined} Decoded ID, or undefined for invalid encoding.
 */
function decodeCardId(segment) {
  try {
    return decodeURIComponent(segment);
  } catch (error) {
    if (error instanceof URIError) return undefined;
    throw error;
  }
}

/** Dispatches browser requests to the collection views and form actions. */
async function handleRequest(request, response, collection, token) {
  const path = request.url?.split('?', 1)[0];
  const method = request.method;
  if (method === 'GET' && path === '/') {
    return sendPage(response, 200, renderCollection(collection.list()));
  }
  if (method === 'GET' && path === '/styles.css') {
    response.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
    return response.end(stylesheet);
  }
  if (path === '/cards/new') {
    if (method === 'GET') return sendPage(response, 200, renderCardForm(token));
    if (method === 'POST') return submitCardForm(request, response, collection, token);
  }

  const cardRoute = path?.match(/^\/cards\/([^/]+)(?:\/(edit|remove))?$/);
  if (cardRoute && (method === 'GET' || (method === 'POST' && cardRoute[2]))) {
    const card = collection.find(decodeCardId(cardRoute[1]));
    if (!card) return sendMissingCard(response);

    switch (cardRoute[2]) {
      case 'edit':
        return method === 'GET'
          ? sendPage(response, 200, renderCardForm(token, { cardId: card.id, values: card }))
          : submitCardForm(request, response, collection, token, card.id);
      case 'remove':
        if (method === 'GET') return sendPage(response, 200, renderRemoval(card, token));
        await readVerifiedForm(request, token);
        if (!collection.remove(card.id)) return sendMissingCard(response);
        return redirectAfterSave(response, '/');
      default:
        return sendPage(response, 200, renderDetails(card));
    }
  }

  return sendPage(response, 404, renderMessage('Page not found', 'The page you requested does not exist.'));
}

/**
 * Creates the collection HTTP server without binding a port.
 * @param {import('./card-collection').CardCollection} collection Saved card storage.
 * @returns {import('node:http').Server} Unstarted HTTP server.
 */
function createApp(collection) {
  const token = randomBytes(32).toString('hex');
  return createServer(async (request, response) => {
    try {
      await handleRequest(request, response, collection, token);
    } catch (error) {
      if (request.aborted || response.destroyed) return;
      if (error instanceof FormRequestError) {
        sendPage(response, error.status, renderMessage('Form not submitted', error.message));
      } else {
        console.error('Could not handle collection request:', error);
        if (!response.headersSent) {
          sendPage(response, 500, renderMessage('Something went wrong', 'The collection request could not be completed.'));
        } else {
          response.end();
        }
      }
    } finally {
      // Consume any remaining body from requests that were rejected early.
      if (!request.readableEnded && !request.destroyed) request.resume();
    }
  });
}

module.exports = { createApp };
