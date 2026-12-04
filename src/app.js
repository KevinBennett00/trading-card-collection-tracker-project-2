'use strict';

const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { renderCollection, renderDetails, renderMessage } = require('./views');

const stylesheet = readFileSync(join(__dirname, '../public/styles.css'));

/** Sends an HTML page with the selected HTTP status and security headers. */
function sendPage(response, status, html) {
  response.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': "default-src 'none'; style-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(html);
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

/**
 * Creates the collection HTTP server without binding a port.
 * @param {import('./card-collection').CardCollection} collection Saved card storage.
 * @returns {import('node:http').Server} Unstarted HTTP server.
 */
function createApp(collection) {
  return createServer((request, response) => {
    const path = request.url?.split('?', 1)[0];
    if (request.method === 'GET') {
      if (path === '/') {
        return sendPage(response, 200, renderCollection(collection.list()));
      }

      if (path === '/styles.css') {
        response.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
        return response.end(stylesheet);
      }

      const detailsRoute = path?.match(/^\/cards\/([^/]+)$/);
      if (detailsRoute) {
        const card = collection.find(decodeCardId(detailsRoute[1]));
        if (card) return sendPage(response, 200, renderDetails(card));
        return sendPage(response, 404, renderMessage('Card not found', 'This card is not in the collection.'));
      }
    }

    return sendPage(response, 404, renderMessage('Page not found', 'The page you requested does not exist.'));
  });
}

module.exports = { createApp };
