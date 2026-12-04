'use strict';

const { createServer } = require('node:http');

/**
 * Creates the starter HTTP server without binding a port so tests can use a free port.
 * @returns {import('node:http').Server} Unstarted HTTP server.
 */
function createApp() {
  return createServer((request, response) => {
    const isHome = request.method === 'GET' && request.url === '/';
    response.writeHead(isHome ? 200 : 404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(isHome ? 'Trading Card Collection Tracker\n' : 'Not found\n');
  });
}

module.exports = { createApp };
