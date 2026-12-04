'use strict';

const { join } = require('node:path');
const { createApp } = require('./app');
const { CardCollection } = require('./card-collection');

const port = Number(process.env.PORT || 8080);
const collectionFile = process.env.COLLECTION_FILE || join(__dirname, '../data/cards.json');
const collection = new CardCollection(collectionFile);

createApp(collection).listen(port, '0.0.0.0', () => {
  console.log(`Trading Card Collection Tracker listening on port ${port}`);
});
