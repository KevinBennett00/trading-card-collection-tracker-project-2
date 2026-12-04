'use strict';

const { createApp } = require('./app');

const port = Number(process.env.PORT || 8080);
createApp().listen(port, '0.0.0.0', () => {
  console.log(`Trading Card Collection Tracker listening on port ${port}`);
});
