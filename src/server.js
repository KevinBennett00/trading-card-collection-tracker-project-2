'use strict';

const { join } = require('node:path');
const { parseArgs } = require('node:util');
const { createApp } = require('./app');
const { CardCollection } = require('./card-collection');

const { values } = parseArgs({ options: {
  host: { type: 'string' },
  port: { type: 'string' },
  // Node already fails on a port conflict; accept the preview launcher's flag.
  strictPort: { type: 'boolean' },
} });
const host = values.host ?? '0.0.0.0';
const port = Number(values.port ?? (process.env.PORT || 8080));
const collectionFile = process.env.COLLECTION_FILE || join(__dirname, '../data/cards.json');
const collection = new CardCollection(collectionFile);

createApp(collection).listen(port, host, () => {
  console.log(`Trading Card Collection Tracker listening on port ${port}`);
});
